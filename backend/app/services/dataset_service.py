import os
from pathlib import Path
from typing import Dict, List, Any, Optional
import pandas as pd
import numpy as np
from app.config import settings

class DatasetService:
    """Provides safe reading, paginated previewing, sorting, and filtering of datasets."""

    @staticmethod
    def get_file_path(filename: str) -> Path:
        """Resolve filename to secure data path."""
        # sanitize filename
        clean_name = os.path.basename(filename)
        return settings.DATA_DIR / clean_name

    @classmethod
    def load_dataframe(cls, filename: str) -> Optional[pd.DataFrame]:
        path = cls.get_file_path(filename)
        if not path.exists():
            return None
        try:
            return pd.read_csv(path)
        except Exception as e:
            print(f"Error loading CSV {filename}: {e}")
            return None

    @classmethod
    def get_dataset_preview(
        cls,
        filename: str,
        page: int = 1,
        page_size: int = 50,
        search: Optional[str] = None,
        sort_by: Optional[str] = None,
        sort_asc: bool = True
    ) -> Dict[str, Any]:
        """Returns paginated, searchable, sorted dataset preview with column metadata."""
        df = cls.load_dataframe(filename)
        if df is None or df.empty:
            return {
                "filename": filename,
                "columns": [],
                "column_types": {},
                "total_rows": 0,
                "page": page,
                "page_size": page_size,
                "total_pages": 0,
                "rows": [],
                "summary": {"empty": True}
            }

        # Apply search across all columns
        filtered_df = df.copy()
        if search and search.strip():
            query = search.strip().lower()
            mask = filtered_df.astype(str).apply(lambda row: row.str.lower().str.contains(query).any(), axis=1)
            filtered_df = filtered_df[mask]

        # Apply sorting
        if sort_by and sort_by in filtered_df.columns:
            filtered_df = filtered_df.sort_values(by=sort_by, ascending=sort_asc)

        total_rows = len(filtered_df)
        total_pages = max(1, (total_rows + page_size - 1) // page_size)
        current_page = max(1, min(page, total_pages))

        start_idx = (current_page - 1) * page_size
        end_idx = min(start_idx + page_size, total_rows)

        page_slice = filtered_df.iloc[start_idx:end_idx]

        # Prepare column info
        column_types = {col: str(df[col].dtype) for col in df.columns}
        
        # Replace NaN with None for valid JSON serialization
        rows_records = page_slice.replace({float('nan'): None, np.nan: None}).to_dict(orient="records")

        # Format column list with null counts
        columns_meta = []
        for col in df.columns:
            null_count = int(df[col].isna().sum())
            columns_meta.append({
                "name": str(col),
                "type": str(df[col].dtype),
                "null_count": null_count,
                "has_missing": null_count > 0
            })

        return {
            "filename": filename,
            "columns": columns_meta,
            "column_types": column_types,
            "total_rows": total_rows,
            "page": current_page,
            "page_size": page_size,
            "total_pages": total_pages,
            "rows": rows_records,
            "summary": {
                "total_columns": len(df.columns),
                "total_dataset_records": len(df),
                "filtered_records": total_rows,
                "null_cells": int(df.isna().sum().sum())
            }
        }
