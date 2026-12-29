from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

# Base Schemas
class CaseBase(BaseModel):
    case_number: str
    title: str
    description: Optional[str] = None
    status: str = "ACTIVE"
    risk_level: str = "HIGH"
    total_amount: float = 0.0
    lead_investigator: Optional[str] = "Agent In-Charge"

class CaseCreate(CaseBase):
    pass

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    risk_level: Optional[str] = None
    lead_investigator: Optional[str] = None

class CaseResponse(CaseBase):
    id: int
    created_at: datetime
    updated_at: datetime
    entity_count: Optional[int] = 0
    transaction_count: Optional[int] = 0
    evidence_count: Optional[int] = 0

    class Config:
        from_attributes = True

# Evidence Schemas
class ColumnQualityBreakdown(BaseModel):
    column: str
    inferred_type: str
    expected_type: str
    missing_count: int
    invalid_count: int
    unique_values: int
    sample_value: Optional[str] = None

class ValidationQualityResponse(BaseModel):
    evidence_id: Optional[int] = None
    filename: str
    dataset_type: str
    dataset_name: str
    records: int
    columns: int
    valid_records: int
    invalid_records: int
    duplicates: int
    missing_values: int
    quality_score: float
    is_usable: bool
    missing_required_columns: List[str] = []
    validation_errors: List[str] = []
    column_breakdown: List[ColumnQualityBreakdown] = []

class EvidenceResponse(BaseModel):
    id: int
    case_id: int
    filename: str
    file_type: str
    record_count: int
    valid_count: int
    invalid_count: int
    status: str
    uploaded_at: datetime
    metadata_info: Dict[str, Any] = {}

    class Config:
        from_attributes = True

class ColumnMeta(BaseModel):
    name: str
    type: str
    null_count: int
    has_missing: bool

class DatasetPreviewResponse(BaseModel):
    filename: str
    columns: List[ColumnMeta]
    column_types: Dict[str, str]
    total_rows: int
    page: int
    page_size: int
    total_pages: int
    rows: List[Dict[str, Any]]
    summary: Dict[str, Any]

class EvidenceDashboardStats(BaseModel):
    total_evidence_files: int
    total_records: int
    cdr_records: int
    transaction_records: int
    device_records: int
    overall_quality_score: float
    recent_activities: List[Dict[str, Any]]

# Entity Schemas
class EntityResponse(BaseModel):
    id: int
    case_id: int
    entity_type: str
    value: str
    label: Optional[str] = None
    risk_score: int
    risk_level: str
    risk_reasons: List[str] = []
    metadata_info: Dict[str, Any] = {}
    first_seen: Optional[datetime] = None
    last_seen: Optional[datetime] = None

    class Config:
        from_attributes = True

# Transaction Schemas
class TransactionResponse(BaseModel):
    id: int
    case_id: int
    transaction_id: Optional[str] = None
    timestamp: datetime
    sender_account: str
    receiver_account: str
    amount: float
    upi_id: Optional[str] = None
    phone: Optional[str] = None
    status: str
    hop_level: int
    risk_score: int
    risk_flags: List[str] = []

    class Config:
        from_attributes = True

# Timeline Event Schemas
class TimelineEventResponse(BaseModel):
    id: int
    case_id: int
    timestamp: datetime
    event_type: str
    title: str
    description: Optional[str] = None
    risk_level: str
    entity_ref: Optional[str] = None
    amount: Optional[float] = None

    class Config:
        from_attributes = True

# Dashboard Overview Schemas
class DashboardSummary(BaseModel):
    total_cases: int
    active_cases: int
    total_entities: int
    high_risk_entities: int
    medium_risk_entities: int
    low_risk_entities: int
    total_transactions: int
    total_transaction_value: float
    connected_devices: int
    active_alerts: int
    risk_distribution: Dict[str, int]
    entity_type_distribution: Dict[str, int]
    recent_transactions: List[TransactionResponse]
    priority_entities: List[EntityResponse]
    recent_alerts: List[TimelineEventResponse]
    evidence_stats: Optional[EvidenceDashboardStats] = None

# Graph Schemas
class GraphNode(BaseModel):
    id: str
    label: str
    type: str
    risk_score: int
    risk_level: str
    risk_reasons: List[str] = []
    metadata: Dict[str, Any] = {}

class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    relationship: str
    label: Optional[str] = None
    amount: Optional[float] = None
    properties: Dict[str, Any] = {}

class NetworkGraphData(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    total_nodes: int
    total_edges: int

# Fraud Path Schemas
class FraudPathRequest(BaseModel):
    source: str
    target: str

class FraudPathResponse(BaseModel):
    path: List[str]
    hops: int
    total_amount: float
    time_span_minutes: float
    entities: List[EntityResponse]
    transactions: List[TransactionResponse]
    risk_score: int
    risk_factors: List[str]
