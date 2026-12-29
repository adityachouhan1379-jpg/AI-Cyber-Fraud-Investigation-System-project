from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import pandas as pd
from app.db.database import get_db
from app.db.models import Transaction, Case
from app.models.schemas import TransactionResponse
from app.config import settings
from app.analytics.correlation import CorrelationEngine

router = APIRouter(prefix="/transactions", tags=["Transactions"])

@router.get("/case/{case_id}", response_model=List[TransactionResponse])
def get_case_transactions(
    case_id: int,
    sender: Optional[str] = None,
    receiver: Optional[str] = None,
    min_amount: Optional[float] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).filter(Transaction.case_id == case_id)
    if sender:
        query = query.filter(Transaction.sender_account.ilike(f"%{sender}%"))
    if receiver:
        query = query.filter(Transaction.receiver_account.ilike(f"%{receiver}%"))
    if min_amount:
        query = query.filter(Transaction.amount >= min_amount)

    return query.order_by(Transaction.timestamp.asc()).all()

@router.get("/case/{case_id}/chains")
def get_transaction_chains(case_id: int, db: Session = Depends(get_db)):
    tx_path = settings.DATA_DIR / "transactions.csv"
    if not tx_path.exists():
        return []
    tx_df = pd.read_csv(tx_path)
    return CorrelationEngine.build_transaction_chains(tx_df)
