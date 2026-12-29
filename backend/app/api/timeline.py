from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.db.database import get_db
from app.db.models import TimelineEvent
from app.models.schemas import TimelineEventResponse

router = APIRouter(prefix="/timeline", tags=["Timeline"])

@router.get("/case/{case_id}", response_model=List[TimelineEventResponse])
def get_timeline(
    case_id: int,
    event_type: Optional[str] = None,
    risk_level: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(TimelineEvent).filter(TimelineEvent.case_id == case_id)
    if event_type and event_type != "ALL":
        query = query.filter(TimelineEvent.event_type == event_type)
    if risk_level and risk_level != "ALL":
        query = query.filter(TimelineEvent.risk_level == risk_level)

    return query.order_by(TimelineEvent.timestamp.asc()).all()
