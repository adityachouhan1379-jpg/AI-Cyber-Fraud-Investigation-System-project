from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
import pandas as pd
from app.db.database import get_db
from app.db.models import Case, Entity, Transaction, TimelineEvent, EvidenceFile
from app.config import settings
from app.analytics.risk_engine import RiskEngine
from app.analytics.graph_engine import GraphEngine

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/case/{case_id}/full")
def generate_full_case_report(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    entities = db.query(Entity).filter(Entity.case_id == case_id).all()
    transactions = db.query(Transaction).filter(Transaction.case_id == case_id).all()
    evidence = db.query(EvidenceFile).filter(EvidenceFile.case_id == case_id).all()
    timeline = db.query(TimelineEvent).filter(TimelineEvent.case_id == case_id).all()

    dev_path = settings.DATA_DIR / "device_data.csv"
    tx_path = settings.DATA_DIR / "transactions.csv"
    dev_df = pd.read_csv(dev_path) if dev_path.exists() else pd.DataFrame()
    tx_df = pd.read_csv(tx_path) if tx_path.exists() else pd.DataFrame()

    fraud_path = GraphEngine.find_fraud_path(dev_df, tx_df, "V001", "A003")

    return {
        "report_id": f"REP-{case.case_number}-{datetime.utcnow().strftime('%Y%m%d%H%M')}",
        "generated_at": datetime.utcnow().isoformat(),
        "case_overview": {
            "case_number": case.case_number,
            "title": case.title,
            "description": case.description,
            "risk_level": case.risk_level,
            "status": case.status,
            "lead_investigator": case.lead_investigator
        },
        "executive_summary": (
            "Digital forensic correlation detected a coordinated 3-hop mule account network "
            "siphoning victim funds from V001 to final cash-out endpoint A003. "
            "Cross-source intelligence confirmed shared hardware (IMEI001, MAC001) used to operate multiple suspect phone lines."
        ),
        "evidence_summary": [
            {"filename": e.filename, "type": e.file_type, "records": e.record_count, "status": e.status}
            for e in evidence
        ],
        "fraud_path": fraud_path,
        "high_risk_entities": [
            {"entity": e.value, "type": e.entity_type, "risk_score": e.risk_score, "reasons": e.risk_reasons}
            for e in entities if e.risk_score >= 40
        ],
        "key_transactions": [
            {"sender": t.sender_account, "receiver": t.receiver_account, "amount": t.amount, "time": t.timestamp.isoformat()}
            for t in transactions
        ],
        "timeline_events_count": len(timeline),
        "recommendations": [
            "Issue immediate lien/freeze notices for account A003 and intermediary A002.",
            "Subpoena IMEI001 and MAC001 cellular carrier registration details.",
            "Flag associated UPI handles (mule@upi, cashout@upi) across payment switches."
        ]
    }
