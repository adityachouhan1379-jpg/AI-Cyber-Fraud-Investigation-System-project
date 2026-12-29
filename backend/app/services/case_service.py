import os
from datetime import datetime
import pandas as pd
from sqlalchemy.orm import Session
from app.config import settings
from app.db.models import Case, EvidenceFile, Entity, Transaction, TimelineEvent
from app.analytics.risk_engine import RiskEngine
from app.analytics.correlation import CorrelationEngine

class CaseService:
    @staticmethod
    def ensure_default_case(db: Session) -> Case:
        """Seeds or returns the primary investigation case with data from the real CSV files."""
        existing = db.query(Case).filter(Case.case_number == "CASE-2026-001").first()
        if existing:
            return existing

        # Create new primary case
        case = Case(
            case_number="CASE-2026-001",
            title="Operation ShadowHop: Multi-Stage Mule & UPI Laundering",
            description="Investigation into rapid multi-hop digital fund siphon targeting victim V001 through layered intermediary mule accounts (A001 -> A002 -> A003) and shared hardware infrastructure.",
            status="ACTIVE",
            risk_level="CRITICAL",
            total_amount=143000.0,
            lead_investigator="Senior Cyber Inspector",
            created_at=datetime.utcnow()
        )
        db.add(case)
        db.commit()
        db.refresh(case)

        # Ingest the 3 primary CSVs
        cdr_path = settings.DATA_DIR / "cdr.csv"
        tx_path = settings.DATA_DIR / "transactions.csv"
        dev_path = settings.DATA_DIR / "device_data.csv"

        cdr_df = pd.read_csv(cdr_path) if cdr_path.exists() else pd.DataFrame()
        tx_df = pd.read_csv(tx_path) if tx_path.exists() else pd.DataFrame()
        dev_df = pd.read_csv(dev_path) if dev_path.exists() else pd.DataFrame()

        # Add Evidence records
        if not cdr_df.empty:
            db.add(EvidenceFile(
                case_id=case.id,
                filename="cdr.csv",
                file_type="CDR",
                record_count=len(cdr_df),
                valid_count=len(cdr_df),
                invalid_count=0,
                status="VALIDATED",
                metadata_info={"columns": list(cdr_df.columns), "source": "Telecom Provider"}
            ))

        if not tx_df.empty:
            db.add(EvidenceFile(
                case_id=case.id,
                filename="transactions.csv",
                file_type="TRANSACTIONS",
                record_count=len(tx_df),
                valid_count=len(tx_df),
                invalid_count=0,
                status="VALIDATED",
                metadata_info={"columns": list(tx_df.columns), "source": "Core Banking / UPI Switch"}
            ))

        if not dev_df.empty:
            db.add(EvidenceFile(
                case_id=case.id,
                filename="device_data.csv",
                file_type="DEVICE",
                record_count=len(dev_df),
                valid_count=len(dev_df),
                invalid_count=0,
                status="VALIDATED",
                metadata_info={"columns": list(dev_df.columns), "source": "Digital Forensics / App Logs"}
            ))

        # Calculate risks & store entities
        risk_profiles = RiskEngine.calculate_entity_risks(dev_df, tx_df, cdr_df)

        for entity_val, profile in risk_profiles.items():
            db.add(Entity(
                case_id=case.id,
                entity_type=profile["type"],
                value=entity_val,
                label=f"{profile['type']} - {entity_val}",
                risk_score=profile["score"],
                risk_level=profile["level"],
                risk_reasons=profile["reasons"],
                metadata_info={},
                first_seen=datetime(2026, 9, 18, 10, 30),
                last_seen=datetime(2026, 9, 18, 10, 45)
            ))

        # Store transactions
        if not tx_df.empty:
            for idx, row in tx_df.iterrows():
                amt = float(row.get("amount", 0))
                db.add(Transaction(
                    case_id=case.id,
                    transaction_id=f"TXN-2026-0918-00{idx+1}",
                    timestamp=pd.to_datetime(row["timestamp"]).to_pydatetime() if "timestamp" in row else datetime.utcnow(),
                    sender_account=str(row["sender_account"]),
                    receiver_account=str(row["receiver_account"]),
                    amount=amt,
                    upi_id=str(row.get("upi_id", "")),
                    phone=str(row.get("phone", "")),
                    status="COMPLETED",
                    hop_level=idx + 1,
                    risk_score=85 if str(row["receiver_account"]) == "A002" else (45 if str(row["receiver_account"]) == "A001" else 10),
                    risk_flags=["Layered Pass-through", "Rapid Movement"] if idx > 0 else ["Victim Debited"]
                ))

        # Store Timeline Events
        events = [
            (datetime(2026, 9, 18, 10, 30), "CALL", "Incoming Pre-Fraud Voice Call", "Victim 9876543210 received spoofed call from suspect line 9000000001 (IMEI001).", "MEDIUM", "9876543210", None),
            (datetime(2026, 9, 18, 10, 31), "TRANSACTION", "Initial Victim Debit (₹50,000)", "Victim V001 transferred ₹50,000 to primary mule account A001 via victim@upi.", "HIGH", "V001", 50000.0),
            (datetime(2026, 9, 18, 10, 34), "TRANSACTION", "First Hop Fund Layering (₹48,000)", "A001 rapidly moved ₹48,000 to intermediary account A002 via mule@upi (3 mins elapsed).", "HIGH", "A001", 48000.0),
            (datetime(2026, 9, 18, 10, 35), "DEVICE_CHANGE", "Hardware Correlation Alert", "Device IMEI001 and MAC001 detected switching SIM identity to 9876500000.", "CRITICAL", "IMEI001", None),
            (datetime(2026, 9, 18, 10, 37), "TRANSACTION", "Second Hop Fund Layering (₹45,000)", "A002 moved ₹45,000 to cash-out account A003 via cashout@upi (3 mins elapsed).", "CRITICAL", "A002", 45000.0),
            (datetime(2026, 9, 18, 10, 42), "CALL", "Suspect Coordination Call", "Secondary suspect 9000000002 communicated with 9000000003 on IMEI002.", "MEDIUM", "9000000002", None),
        ]

        for ts, ev_type, title, desc, r_level, ent_ref, amt in events:
            db.add(TimelineEvent(
                case_id=case.id,
                timestamp=ts,
                event_type=ev_type,
                title=title,
                description=desc,
                risk_level=r_level,
                entity_ref=ent_ref,
                amount=amt
            ))

        db.commit()
        db.refresh(case)
        return case
