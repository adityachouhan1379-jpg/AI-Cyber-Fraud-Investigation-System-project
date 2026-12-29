import re
from typing import Dict, List, Any, Optional, Tuple
import pandas as pd
import numpy as np

class ValidationService:
    """Validates digital forensic CSV datasets (CDR, Transactions, Device Data)."""

    SCHEMA_DEFINITIONS = {
        "CDR": {
            "name": "Call Data Records (CDR)",
            "required_columns": ["timestamp", "caller", "receiver", "imei"],
            "optional_columns": ["imsi", "ip", "duration", "cell_id"],
            "type_expectations": {
                "timestamp": "datetime",
                "caller": "phone",
                "receiver": "phone",
                "imei": "imei",
                "imsi": "string",
                "ip": "ip",
            }
        },
        "TRANSACTIONS": {
            "name": "Core Banking / UPI Transactions",
            "required_columns": ["timestamp", "sender_account", "receiver_account", "amount"],
            "optional_columns": ["upi_id", "phone", "transaction_id", "status"],
            "type_expectations": {
                "timestamp": "datetime",
                "sender_account": "string",
                "receiver_account": "string",
                "amount": "numeric_positive",
                "upi_id": "upi",
                "phone": "phone",
            }
        },
        "DEVICE": {
            "name": "Device & Hardware Forensics",
            "required_columns": ["phone", "imei", "mac"],
            "optional_columns": ["imsi", "model", "os"],
            "type_expectations": {
                "phone": "phone",
                "imei": "imei",
                "imsi": "string",
                "mac": "mac",
            }
        }
    }

    @staticmethod
    def detect_schema(df: pd.DataFrame) -> Tuple[str, List[str]]:
        """Detect dataset type from columns and check for missing required fields."""
        if df.empty:
            return "UNKNOWN", ["Empty dataset — no columns detected"]

        cols = [str(c).strip().lower() for c in df.columns]

        # Match CDR
        if "caller" in cols and "receiver" in cols:
            missing = [c for c in ValidationService.SCHEMA_DEFINITIONS["CDR"]["required_columns"] if c not in cols]
            return "CDR", missing

        # Match Transactions
        if "sender_account" in cols and "receiver_account" in cols:
            missing = [c for c in ValidationService.SCHEMA_DEFINITIONS["TRANSACTIONS"]["required_columns"] if c not in cols]
            return "TRANSACTIONS", missing

        # Match Device
        if "imei" in cols and ("mac" in cols or "imsi" in cols or "phone" in cols):
            missing = [c for c in ValidationService.SCHEMA_DEFINITIONS["DEVICE"]["required_columns"] if c not in cols]
            return "DEVICE", missing

        return "UNKNOWN", [f"Unrecognized schema with columns: {', '.join(df.columns)}"]

    @staticmethod
    def validate_value(val: Any, expected_type: str) -> bool:
        """Validate an individual cell value against expected forensic type."""
        if pd.isna(val) or val is None or str(val).strip() == "":
            return True # Missing is counted separately

        s = str(val).strip()

        if expected_type == "numeric_positive":
            try:
                num = float(s)
                return num >= 0
            except ValueError:
                return False

        elif expected_type == "datetime":
            try:
                pd.to_datetime(s)
                return True
            except Exception:
                return False

        elif expected_type == "phone":
            # 10 to 15 digits or standard phone format
            cleaned = re.sub(r"[\s\+\-\(\)]", "", s)
            return cleaned.isdigit() and len(cleaned) >= 7

        elif expected_type == "imei":
            # standard IMEI or IMEI identifier e.g. IMEI001 or 15 digits
            return len(s) >= 4

        elif expected_type == "mac":
            # standard MAC or identifier e.g. MAC001 or AA:BB:CC:DD:EE:FF
            return len(s) >= 4

        elif expected_type == "ip":
            # simple IP pattern
            parts = s.split(".")
            if len(parts) == 4:
                return all(p.isdigit() and 0 <= int(p) <= 255 for p in parts)
            return True

        elif expected_type == "upi":
            return "@" in s or len(s) >= 3

        return True

    @classmethod
    def analyze_dataset(cls, df: pd.DataFrame, filename: str, file_type: Optional[str] = None) -> Dict[str, Any]:
        """Perform comprehensive data quality analysis."""
        detected_type, missing_cols = cls.detect_schema(df)
        final_type = file_type if file_type and file_type != "UNKNOWN" else detected_type

        total_rows = len(df)
        total_cols = len(df.columns)
        total_cells = total_rows * total_cols if total_rows > 0 and total_cols > 0 else 1

        if total_rows == 0:
            return {
                "filename": filename,
                "dataset_type": "EMPTY",
                "dataset_name": "Empty File",
                "records": 0,
                "columns": total_cols,
                "valid_records": 0,
                "invalid_records": 0,
                "duplicates": 0,
                "missing_values": 0,
                "quality_score": 0.0,
                "is_usable": False,
                "missing_required_columns": missing_cols,
                "column_breakdown": [],
                "validation_errors": ["The uploaded file contains no data rows."],
            }

        # Check duplicates
        duplicate_rows = int(df.duplicated().sum())

        # Column breakdown
        column_breakdown = []
        total_missing = 0
        total_invalid_cells = 0
        invalid_row_indices = set()

        type_specs = cls.SCHEMA_DEFINITIONS.get(final_type, {}).get("type_expectations", {})

        for col in df.columns:
            col_clean = str(col).strip().lower()
            col_series = df[col]
            missing_count = int(col_series.isna().sum() + (col_series.astype(str).str.strip() == "").sum())
            total_missing += missing_count

            # Inferred type and validation
            expected_type = type_specs.get(col_clean, "string")
            invalid_count = 0

            for idx, val in enumerate(col_series):
                if pd.isna(val) or str(val).strip() == "":
                    continue
                if not cls.validate_value(val, expected_type):
                    invalid_count += 1
                    invalid_row_indices.add(idx)

            total_invalid_cells += invalid_count

            sample_val = None
            non_nulls = col_series.dropna()
            if len(non_nulls) > 0:
                sample_val = str(non_nulls.iloc[0])

            column_breakdown.append({
                "column": str(col),
                "inferred_type": str(col_series.dtype),
                "expected_type": expected_type,
                "missing_count": missing_count,
                "invalid_count": invalid_count,
                "unique_values": int(col_series.nunique()),
                "sample_value": sample_val
            })

        # Calculate rows with issues
        rows_with_missing = set(np.where(df.isna().any(axis=1))[0])
        problematic_rows = len(invalid_row_indices.union(rows_with_missing))
        valid_records = max(0, total_rows - problematic_rows - duplicate_rows)

        # Quality score formula (percentage of clean cells)
        problem_score = ((total_missing + total_invalid_cells + (duplicate_rows * total_cols)) / total_cells) * 100
        quality_score = max(0.0, min(100.0, round(100.0 - problem_score, 1)))

        validation_errors = []
        if len(missing_cols) > 0 and final_type != "UNKNOWN":
            validation_errors.append(f"Missing required columns for {final_type}: {', '.join(missing_cols)}")
        if duplicate_rows > 0:
            validation_errors.append(f"Detected {duplicate_rows} exact duplicate row(s)")
        if total_missing > 0:
            validation_errors.append(f"Detected {total_missing} empty/null field(s)")
        if total_invalid_cells > 0:
            validation_errors.append(f"Detected {total_invalid_cells} cell(s) with invalid type format")

        schema_meta = cls.SCHEMA_DEFINITIONS.get(final_type, {"name": "Custom Dataset"})

        return {
            "filename": filename,
            "dataset_type": final_type,
            "dataset_name": schema_meta.get("name", final_type),
            "records": total_rows,
            "columns": total_cols,
            "valid_records": valid_records,
            "invalid_records": problematic_rows,
            "duplicates": duplicate_rows,
            "missing_values": total_missing,
            "quality_score": quality_score,
            "is_usable": len(missing_cols) == 0 and quality_score >= 50.0,
            "missing_required_columns": missing_cols,
            "column_breakdown": column_breakdown,
            "validation_errors": validation_errors,
        }
