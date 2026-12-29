from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import pandas as pd
from app.db.database import get_db
from app.config import settings
from app.analytics.risk_engine import RiskEngine

router = APIRouter(prefix="/risk", tags=["Risk Analysis"])

@router.get("/case/{case_id}/analysis")
def get_risk_analysis(case_id: int, db: Session = Depends(get_db)):
    dev_path = settings.DATA_DIR / "device_data.csv"
    tx_path = settings.DATA_DIR / "transactions.csv"
    cdr_path = settings.DATA_DIR / "cdr.csv"

    dev_df = pd.read_csv(dev_path) if dev_path.exists() else pd.DataFrame()
    tx_df = pd.read_csv(tx_path) if tx_path.exists() else pd.DataFrame()
    cdr_df = pd.read_csv(cdr_path) if cdr_path.exists() else pd.DataFrame()

    profiles = RiskEngine.calculate_entity_risks(dev_df, tx_df, cdr_df)

    high_risk = [p for p in profiles.values() if p["level"] == "HIGH" or p["score"] >= 70]
    med_risk = [p for p in profiles.values() if p["level"] == "MEDIUM"]
    low_risk = [p for p in profiles.values() if p["level"] == "LOW"]

    return {
        "summary": {
            "high_risk_count": len(high_risk),
            "medium_risk_count": len(med_risk),
            "low_risk_count": len(low_risk),
            "total_evaluated": len(profiles)
        },
        "high_risk_entities": high_risk,
        "medium_risk_entities": med_risk,
        "low_risk_entities": low_risk,
        "all_profiles": list(profiles.values())
    }
