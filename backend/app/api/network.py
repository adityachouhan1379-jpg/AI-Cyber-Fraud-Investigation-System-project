from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import pandas as pd
from app.db.database import get_db
from app.models.schemas import NetworkGraphData, FraudPathRequest, FraudPathResponse
from app.config import settings
from app.analytics.graph_engine import GraphEngine

router = APIRouter(prefix="/network", tags=["Network Graph"])

def load_dfs():
    dev_path = settings.DATA_DIR / "device_data.csv"
    tx_path = settings.DATA_DIR / "transactions.csv"
    cdr_path = settings.DATA_DIR / "cdr.csv"

    dev_df = pd.read_csv(dev_path) if dev_path.exists() else pd.DataFrame()
    tx_df = pd.read_csv(tx_path) if tx_path.exists() else pd.DataFrame()
    cdr_df = pd.read_csv(cdr_path) if cdr_path.exists() else pd.DataFrame()
    return dev_df, tx_df, cdr_df

@router.get("/case/{case_id}", response_model=NetworkGraphData)
def get_network_graph(case_id: int, db: Session = Depends(get_db)):
    dev_df, tx_df, cdr_df = load_dfs()
    graph_data = GraphEngine.build_network(dev_df, tx_df, cdr_df)
    return NetworkGraphData(**graph_data)

@router.post("/fraud-path")
def find_fraud_path(req: FraudPathRequest, db: Session = Depends(get_db)):
    dev_df, tx_df, cdr_df = load_dfs()
    result = GraphEngine.find_fraud_path(dev_df, tx_df, req.source, req.target)
    if not result:
        raise HTTPException(status_code=404, detail=f"No money flow path found from {req.source} to {req.target}")
    return result
