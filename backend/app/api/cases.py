from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.db.models import Case, Entity, Transaction, EvidenceFile, TimelineEvent
from app.models.schemas import (
    CaseResponse,
    CaseCreate,
    CaseUpdate,
    DashboardSummary,
    TransactionResponse,
    EntityResponse,
    TimelineEventResponse,
    EvidenceDashboardStats
)
from app.services.case_service import CaseService
from app.services.ingestion_service import IngestionService

router = APIRouter(prefix="/cases", tags=["Cases"])

@router.get("/", response_model=List[CaseResponse])
def get_cases(db: Session = Depends(get_db)):
    CaseService.ensure_default_case(db)
    cases = db.query(Case).all()
    results = []
    for c in cases:
        c_res = CaseResponse.model_validate(c)
        c_res.entity_count = db.query(Entity).filter(Entity.case_id == c.id).count()
        c_res.transaction_count = db.query(Transaction).filter(Transaction.case_id == c.id).count()
        c_res.evidence_count = db.query(EvidenceFile).filter(EvidenceFile.case_id == c.id).count()
        results.append(c_res)
    return results

@router.get("/{case_id}", response_model=CaseResponse)
def get_case(case_id: int, db: Session = Depends(get_db)):
    c = db.query(Case).filter(Case.id == case_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")
    c_res = CaseResponse.model_validate(c)
    c_res.entity_count = db.query(Entity).filter(Entity.case_id == c.id).count()
    c_res.transaction_count = db.query(Transaction).filter(Transaction.case_id == c.id).count()
    c_res.evidence_count = db.query(EvidenceFile).filter(EvidenceFile.case_id == c.id).count()
    return c_res

@router.get("/{case_id}/dashboard-summary", response_model=DashboardSummary)
def get_dashboard_summary(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        case = CaseService.ensure_default_case(db)

    total_cases = db.query(Case).count()
    active_cases = db.query(Case).filter(Case.status == "ACTIVE").count()
    
    entities = db.query(Entity).filter(Entity.case_id == case.id).all()
    transactions = db.query(Transaction).filter(Transaction.case_id == case.id).order_by(Transaction.timestamp.desc()).all()
    timeline = db.query(TimelineEvent).filter(TimelineEvent.case_id == case.id).order_by(TimelineEvent.timestamp.desc()).all()
    evidence_files = db.query(EvidenceFile).filter(EvidenceFile.case_id == case.id).all()

    high_risk = sum(1 for e in entities if e.risk_level == "HIGH" or e.risk_level == "CRITICAL")
    med_risk = sum(1 for e in entities if e.risk_level == "MEDIUM")
    low_risk = sum(1 for e in entities if e.risk_level == "LOW")

    total_val = sum(t.amount for t in transactions)
    connected_devs = sum(1 for e in entities if e.entity_type in ["IMEI", "MAC", "PHONE"])

    # Distributions
    entity_dist = {}
    for e in entities:
        entity_dist[e.entity_type] = entity_dist.get(e.entity_type, 0) + 1

    risk_dist = {
        "CRITICAL": sum(1 for e in entities if e.risk_level == "CRITICAL"),
        "HIGH": sum(1 for e in entities if e.risk_level == "HIGH"),
        "MEDIUM": med_risk,
        "LOW": low_risk
    }

    priority_entities = [e for e in entities if e.risk_score >= 40]
    priority_entities.sort(key=lambda x: x.risk_score, reverse=True)

    # Calculate real evidence stats
    total_ev_records = sum(f.record_count for f in evidence_files)
    cdr_recs = sum(f.record_count for f in evidence_files if f.file_type == "CDR")
    tx_recs = sum(f.record_count for f in evidence_files if f.file_type == "TRANSACTIONS")
    dev_recs = sum(f.record_count for f in evidence_files if f.file_type == "DEVICE")
    
    quality_scores = [
        f.metadata_info.get("quality_score", 100.0) for f in evidence_files if f.metadata_info and isinstance(f.metadata_info, dict)
    ]
    avg_quality = round(sum(quality_scores) / len(quality_scores), 1) if quality_scores else 100.0

    ev_stats = EvidenceDashboardStats(
        total_evidence_files=len(evidence_files),
        total_records=total_ev_records,
        cdr_records=cdr_recs,
        transaction_records=tx_recs,
        device_records=dev_recs,
        overall_quality_score=avg_quality,
        recent_activities=IngestionService.get_recent_activities()
    )

    return DashboardSummary(
        total_cases=total_cases,
        active_cases=active_cases,
        total_entities=len(entities),
        high_risk_entities=high_risk,
        medium_risk_entities=med_risk,
        low_risk_entities=low_risk,
        total_transactions=len(transactions),
        total_transaction_value=total_val,
        connected_devices=connected_devs,
        active_alerts=len([t for t in timeline if t.risk_level in ["HIGH", "CRITICAL"]]),
        risk_distribution=risk_dist,
        entity_type_distribution=entity_dist,
        recent_transactions=[TransactionResponse.model_validate(t) for t in transactions[:10]],
        priority_entities=[EntityResponse.model_validate(e) for e in priority_entities[:6]],
        recent_alerts=[TimelineEventResponse.model_validate(t) for t in timeline[:6]],
        evidence_stats=ev_stats
    )
