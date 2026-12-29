from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
import pandas as pd
from app.db.database import get_db
from app.db.models import Entity, Transaction
from app.models.schemas import EntityResponse
from app.config import settings

router = APIRouter(prefix="/entities", tags=["Entities"])

@router.get("/case/{case_id}", response_model=List[EntityResponse])
def get_case_entities(
    case_id: int,
    entity_type: Optional[str] = None,
    risk_level: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Entity).filter(Entity.case_id == case_id)
    if entity_type and entity_type != "ALL":
        query = query.filter(Entity.entity_type == entity_type)
    if risk_level and risk_level != "ALL":
        query = query.filter(Entity.risk_level == risk_level)
    if search:
        query = query.filter(Entity.value.ilike(f"%{search}%"))

    return query.order_by(Entity.risk_score.desc()).all()

@router.get("/{entity_id}", response_model=EntityResponse)
def get_entity_detail(entity_id: int, db: Session = Depends(get_db)):
    ent = db.query(Entity).filter(Entity.id == entity_id).first()
    if not ent:
        raise HTTPException(status_code=404, detail="Entity not found")
    return ent

@router.get("/lookup/{value}")
def lookup_entity_resolution(value: str, db: Session = Depends(get_db)):
    """Full cross-source entity resolution tree: Phone <-> IMEI <-> MAC <-> UPI <-> Account."""
    ent = db.query(Entity).filter(Entity.value == value).first()

    dev_path = settings.DATA_DIR / "device_data.csv"
    tx_path = settings.DATA_DIR / "transactions.csv"
    cdr_path = settings.DATA_DIR / "cdr.csv"

    dev_df = pd.read_csv(dev_path) if dev_path.exists() else pd.DataFrame()
    tx_df = pd.read_csv(tx_path) if tx_path.exists() else pd.DataFrame()
    cdr_df = pd.read_csv(cdr_path) if cdr_path.exists() else pd.DataFrame()

    connected_phones = set()
    connected_imeis = set()
    connected_macs = set()
    connected_accounts = set()
    connected_upis = set()
    incoming_txs = []
    outgoing_txs = []

    # Check devices
    if not dev_df.empty:
        # Match by phone, imei, imsi, mac
        matched_devs = dev_df[
            (dev_df.get("phone", pd.Series(dtype=str)).astype(str) == value) |
            (dev_df.get("imei", pd.Series(dtype=str)).astype(str) == value) |
            (dev_df.get("mac", pd.Series(dtype=str)).astype(str) == value) |
            (dev_df.get("imsi", pd.Series(dtype=str)).astype(str) == value)
        ]
        for _, r in matched_devs.iterrows():
            if "phone" in r and pd.notna(r["phone"]): connected_phones.add(str(r["phone"]))
            if "imei" in r and pd.notna(r["imei"]): connected_imeis.add(str(r["imei"]))
            if "mac" in r and pd.notna(r["mac"]): connected_macs.add(str(r["mac"]))

    # Check transactions
    if not tx_df.empty:
        # If value is account or phone
        out_rows = tx_df[tx_df["sender_account"].astype(str) == value]
        in_rows = tx_df[tx_df["receiver_account"].astype(str) == value]
        phone_rows = tx_df[tx_df.get("phone", pd.Series(dtype=str)).astype(str) == value]

        for _, r in out_rows.iterrows():
            outgoing_txs.append({
                "to": str(r["receiver_account"]),
                "amount": float(r["amount"]),
                "timestamp": str(r.get("timestamp", "")),
                "upi_id": str(r.get("upi_id", ""))
            })
            connected_accounts.add(str(r["receiver_account"]))
            if "upi_id" in r and pd.notna(r["upi_id"]): connected_upis.add(str(r["upi_id"]))

        for _, r in in_rows.iterrows():
            incoming_txs.append({
                "from": str(r["sender_account"]),
                "amount": float(r["amount"]),
                "timestamp": str(r.get("timestamp", "")),
                "upi_id": str(r.get("upi_id", ""))
            })
            connected_accounts.add(str(r["sender_account"]))
            if "upi_id" in r and pd.notna(r["upi_id"]): connected_upis.add(str(r["upi_id"]))

        for _, r in phone_rows.iterrows():
            connected_accounts.add(str(r["receiver_account"]))
            connected_accounts.add(str(r["sender_account"]))

    # Remove self from connected sets
    connected_phones.discard(value)
    connected_imeis.discard(value)
    connected_macs.discard(value)
    connected_accounts.discard(value)
    connected_upis.discard(value)

    return {
        "entity_value": value,
        "entity_type": ent.entity_type if ent else "UNKNOWN",
        "risk_score": ent.risk_score if ent else 0,
        "risk_level": ent.risk_level if ent else "LOW",
        "risk_reasons": ent.risk_reasons if ent else [],
        "resolution_tree": {
            "connected_phone_numbers": list(connected_phones),
            "associated_imeis": list(connected_imeis),
            "associated_mac_addresses": list(connected_macs),
            "associated_accounts": list(connected_accounts),
            "associated_upis": list(connected_upis),
        },
        "financial_summary": {
            "incoming_transactions": incoming_txs,
            "outgoing_transactions": outgoing_txs,
            "total_received": sum(t["amount"] for t in incoming_txs),
            "total_sent": sum(t["amount"] for t in outgoing_txs)
        }
    }
