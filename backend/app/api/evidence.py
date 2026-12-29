from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
import io
import pandas as pd
from app.db.database import get_db
from app.db.models import EvidenceFile, Case
from app.models.schemas import (
    EvidenceResponse,
    ValidationQualityResponse,
    DatasetPreviewResponse,
    EvidenceDashboardStats
)
from app.services.validation_service import ValidationService
from app.services.dataset_service import DatasetService
from app.services.ingestion_service import IngestionService

router = APIRouter(prefix="/evidence", tags=["Evidence Ingestion & Data Intelligence"])

@router.get("/", response_model=List[EvidenceResponse])
def get_all_evidence(case_id: Optional[int] = None, db: Session = Depends(get_db)):
    """List all ingested evidence files."""
    query = db.query(EvidenceFile)
    if case_id:
        query = query.filter(EvidenceFile.case_id == case_id)
    return query.all()

@router.get("/case/{case_id}", response_model=List[EvidenceResponse])
def get_case_evidence(case_id: int, db: Session = Depends(get_db)):
    """List evidence files for a specific case."""
    return db.query(EvidenceFile).filter(EvidenceFile.case_id == case_id).all()

@router.get("/dashboard-stats", response_model=EvidenceDashboardStats)
def get_evidence_dashboard_stats(case_id: int = 1, db: Session = Depends(get_db)):
    """Calculate and return real evidence metrics from ingested files for the dashboard."""
    files = db.query(EvidenceFile).filter(EvidenceFile.case_id == case_id).all()
    
    total_records = sum(f.record_count for f in files)
    cdr_records = sum(f.record_count for f in files if f.file_type == "CDR")
    tx_records = sum(f.record_count for f in files if f.file_type == "TRANSACTIONS")
    dev_records = sum(f.record_count for f in files if f.file_type == "DEVICE")
    
    quality_scores = [
        f.metadata_info.get("quality_score", 100.0) for f in files if f.metadata_info
    ]
    avg_quality = round(sum(quality_scores) / len(quality_scores), 1) if quality_scores else 100.0

    return EvidenceDashboardStats(
        total_evidence_files=len(files),
        total_records=total_records,
        cdr_records=cdr_records,
        transaction_records=tx_records,
        device_records=dev_records,
        overall_quality_score=avg_quality,
        recent_activities=IngestionService.get_recent_activities()
    )

@router.get("/{id}", response_model=EvidenceResponse)
def get_evidence_detail(id: int, db: Session = Depends(get_db)):
    """Retrieve detailed metadata for a single evidence file."""
    ev = db.query(EvidenceFile).filter(EvidenceFile.id == id).first()
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Evidence file with ID {id} not found.")
    return ev

@router.get("/{id}/quality", response_model=ValidationQualityResponse)
def get_evidence_quality(id: int, db: Session = Depends(get_db)):
    """Get in-depth data quality and column breakdown for an evidence file."""
    ev = db.query(EvidenceFile).filter(EvidenceFile.id == id).first()
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Evidence file with ID {id} not found.")

    df = DatasetService.load_dataframe(ev.filename)
    if df is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Dataset file '{ev.filename}' could not be read from disk.")

    analysis = ValidationService.analyze_dataset(df, ev.filename, ev.file_type)
    analysis["evidence_id"] = ev.id
    return ValidationQualityResponse(**analysis)

@router.get("/{id}/preview", response_model=DatasetPreviewResponse)
def get_evidence_preview(
    id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    search: Optional[str] = None,
    sort_by: Optional[str] = None,
    sort_asc: bool = True,
    db: Session = Depends(get_db)
):
    """Retrieve paginated rows, columns, and data types for an evidence dataset."""
    ev = db.query(EvidenceFile).filter(EvidenceFile.id == id).first()
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Evidence file with ID {id} not found.")

    preview = DatasetService.get_dataset_preview(
        filename=ev.filename,
        page=page,
        page_size=page_size,
        search=search,
        sort_by=sort_by,
        sort_asc=sort_asc
    )
    return DatasetPreviewResponse(**preview)

@router.post("/{id}/validate", response_model=ValidationQualityResponse)
def trigger_evidence_validation(id: int, db: Session = Depends(get_db)):
    """Re-validate an existing evidence file and update database quality metrics."""
    ev = db.query(EvidenceFile).filter(EvidenceFile.id == id).first()
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Evidence file with ID {id} not found.")

    df = DatasetService.load_dataframe(ev.filename)
    if df is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Dataset file '{ev.filename}' not found.")

    analysis = ValidationService.analyze_dataset(df, ev.filename, ev.file_type)

    # Update database record
    ev.record_count = analysis["records"]
    ev.valid_count = analysis["valid_records"]
    ev.invalid_count = analysis["invalid_records"]
    ev.status = "VALIDATED" if analysis["is_usable"] else "FAILED"
    ev.metadata_info = {
        "columns": list(df.columns),
        "quality_score": analysis["quality_score"],
        "missing_values": analysis["missing_values"],
        "invalid_records": analysis["invalid_records"],
        "duplicates": analysis["duplicates"],
        "is_usable": analysis["is_usable"],
        "validation_errors": analysis["validation_errors"],
        "column_breakdown": analysis["column_breakdown"]
    }
    db.commit()

    IngestionService.log_activity(
        action="VALIDATION",
        status="SUCCESS" if analysis["is_usable"] else "WARNING",
        dataset=ev.filename,
        message=f"{ev.filename} validated ({analysis['records']} records, Quality: {analysis['quality_score']}%)",
        records=analysis["records"],
        quality=analysis["quality_score"]
    )

    analysis["evidence_id"] = ev.id
    return ValidationQualityResponse(**analysis)

@router.post("/validate")
async def validate_file_content(file: UploadFile = File(...)):
    """Directly analyze an un-uploaded CSV file and return quality assessment."""
    content = await file.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty (0 bytes).")

    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to parse CSV: {str(e)}")

    analysis = ValidationService.analyze_dataset(df, file.filename)
    return analysis

@router.post("/upload")
async def upload_evidence_file(
    file: UploadFile = File(...),
    case_id: int = Form(1),
    file_type_override: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """Upload and ingest a forensic CSV evidence file into the case."""
    content = await file.read()

    try:
        result = IngestionService.ingest_file(
            file_content=content,
            original_filename=file.filename,
            case_id=case_id,
            file_type_override=file_type_override,
            db=db
        )
        return {
            "success": True,
            "message": f"Successfully ingested {file.filename} as {result['dataset_type']}.",
            **result
        }
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Ingestion failed: {str(e)}")
