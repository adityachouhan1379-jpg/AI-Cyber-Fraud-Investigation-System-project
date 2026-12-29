export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type EntityType = 'ACCOUNT' | 'PHONE' | 'IMEI' | 'IMSI' | 'MAC' | 'UPI' | 'IP' | 'VICTIM' | 'UNKNOWN';

export interface Case {
  id: number;
  case_number: string;
  title: string;
  description: string;
  status: 'ACTIVE' | 'UNDER_REVIEW' | 'RESOLVED' | 'CLOSED';
  risk_level: RiskLevel;
  total_amount: number;
  lead_investigator: string;
  created_at: string;
  updated_at: string;
  entity_count?: number;
  transaction_count?: number;
  evidence_count?: number;
}

export interface ColumnQualityBreakdown {
  column: string;
  inferred_type: string;
  expected_type: string;
  missing_count: number;
  invalid_count: number;
  unique_values: number;
  sample_value?: string | null;
}

export interface ValidationQualityResponse {
  evidence_id?: number;
  filename: string;
  dataset_type: string;
  dataset_name: string;
  records: number;
  columns: number;
  valid_records: number;
  invalid_records: number;
  duplicates: number;
  missing_values: number;
  quality_score: number;
  is_usable: boolean;
  missing_required_columns: string[];
  validation_errors: string[];
  column_breakdown: ColumnQualityBreakdown[];
}

export interface ColumnMeta {
  name: string;
  type: string;
  null_count: number;
  has_missing: boolean;
}

export interface DatasetPreviewResponse {
  filename: string;
  columns: ColumnMeta[];
  column_types: Record<string, string>;
  total_rows: number;
  page: number;
  page_size: number;
  total_pages: number;
  rows: Record<string, any>[];
  summary: {
    total_columns: number;
    total_dataset_records: number;
    filtered_records: number;
    null_cells: number;
    empty?: boolean;
  };
}

export interface EvidenceDashboardStats {
  total_evidence_files: number;
  total_records: number;
  cdr_records: number;
  transaction_records: number;
  device_records: number;
  overall_quality_score: number;
  recent_activities: {
    id: string;
    action: string;
    status: string;
    dataset: string;
    message: string;
    timestamp: string;
    time_ago: string;
    records: number;
    quality_score: number;
  }[];
}

export interface EvidenceFile {
  id: number;
  case_id: number;
  filename: string;
  file_type: 'CDR' | 'TRANSACTIONS' | 'DEVICE' | 'IPDATA' | string;
  record_count: number;
  valid_count: number;
  invalid_count: number;
  status: 'UPLOADED' | 'PROCESSING' | 'VALIDATED' | 'FAILED' | string;
  uploaded_at: string;
  metadata_info?: {
    columns?: string[];
    quality_score?: number;
    missing_values?: number;
    invalid_records?: number;
    duplicates?: number;
    is_usable?: boolean;
    validation_errors?: string[];
    column_breakdown?: ColumnQualityBreakdown[];
    source?: string;
  };
}

export interface Entity {
  id: number;
  case_id: number;
  entity_type: EntityType;
  value: string;
  label?: string;
  risk_score: number;
  risk_level: RiskLevel;
  risk_reasons: string[];
  metadata_info?: Record<string, any>;
  first_seen?: string;
  last_seen?: string;
}

export interface Transaction {
  id: number;
  case_id: number;
  transaction_id?: string;
  timestamp: string;
  sender_account: string;
  receiver_account: string;
  amount: number;
  upi_id?: string;
  phone?: string;
  status: string;
  hop_level: number;
  risk_score: number;
  risk_flags: string[];
}

export interface TimelineEvent {
  id: number;
  case_id: number;
  timestamp: string;
  event_type: 'TRANSACTION' | 'CALL' | 'DEVICE_CHANGE' | 'RISK_ALERT' | 'SYSTEM' | string;
  title: string;
  description: string;
  risk_level: RiskLevel | 'INFO';
  entity_ref?: string;
  amount?: number;
}

export interface DashboardSummary {
  total_cases: number;
  active_cases: number;
  total_entities: number;
  high_risk_entities: number;
  medium_risk_entities: number;
  low_risk_entities: number;
  total_transactions: number;
  total_transaction_value: number;
  connected_devices: number;
  active_alerts: number;
  risk_distribution: Record<string, number>;
  entity_type_distribution: Record<string, number>;
  recent_transactions: Transaction[];
  priority_entities: Entity[];
  recent_alerts: TimelineEvent[];
  evidence_stats?: EvidenceDashboardStats;
}

export interface GraphNode {
  id: string;
  label: string;
  type: EntityType;
  risk_score: number;
  risk_level: RiskLevel;
  risk_reasons: string[];
  metadata?: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  label?: string;
  amount?: number;
  properties?: Record<string, any>;
}

export interface NetworkGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  total_nodes: number;
  total_edges: number;
}

export interface AIQueryResponse {
  answer: string;
  evidence_sources: string[];
  entities_referenced: string[];
  suggested_followups: string[];
}
