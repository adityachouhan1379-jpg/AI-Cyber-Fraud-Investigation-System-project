import {
  Case,
  EvidenceFile,
  Entity,
  Transaction,
  TimelineEvent,
  DashboardSummary,
  NetworkGraphData,
  AIQueryResponse,
  ValidationQualityResponse,
  DatasetPreviewResponse,
  EvidenceDashboardStats,
} from '../types';

const API_BASE = 'https://cyber-fraud-investigation-platform.onrender.com/api';

export const api = {
  // Health
  checkHealth: async () => {
    const res = await fetch(`${API_BASE}/health`);
    return res.json();
  },

  // Cases
  getCases: async (): Promise<Case[]> => {
    const res = await fetch(`${API_BASE}/cases/`);
    if (!res.ok) throw new Error('Failed to fetch cases');
    return res.json();
  },

  getCase: async (id: number): Promise<Case> => {
    const res = await fetch(`${API_BASE}/cases/${id}`);
    if (!res.ok) throw new Error('Failed to fetch case');
    return res.json();
  },

  getDashboardSummary: async (caseId: number = 1): Promise<DashboardSummary> => {
    const res = await fetch(`${API_BASE}/cases/${caseId}/dashboard-summary`);
    if (!res.ok) throw new Error('Failed to fetch dashboard summary');
    return res.json();
  },

  // Evidence Management & Data Intelligence
  getEvidence: async (caseId?: number): Promise<EvidenceFile[]> => {
    const url = caseId ? `${API_BASE}/evidence/?case_id=${caseId}` : `${API_BASE}/evidence/`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch evidence');
    return res.json();
  },

  getEvidenceDetail: async (id: number): Promise<EvidenceFile> => {
    const res = await fetch(`${API_BASE}/evidence/${id}`);
    if (!res.ok) throw new Error('Failed to fetch evidence details');
    return res.json();
  },

  getEvidenceQuality: async (id: number): Promise<ValidationQualityResponse> => {
    const res = await fetch(`${API_BASE}/evidence/${id}/quality`);
    if (!res.ok) throw new Error('Failed to fetch data quality assessment');
    return res.json();
  },

  getEvidencePreview: async (
    id: number,
    page: number = 1,
    pageSize: number = 50,
    search?: string,
    sortBy?: string,
    sortAsc: boolean = true
  ): Promise<DatasetPreviewResponse> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('page_size', pageSize.toString());
    if (search) params.append('search', search);
    if (sortBy) {
      params.append('sort_by', sortBy);
      params.append('sort_asc', sortAsc.toString());
    }

    const res = await fetch(`${API_BASE}/evidence/${id}/preview?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch dataset preview');
    return res.json();
  },

  triggerEvidenceValidation: async (id: number): Promise<ValidationQualityResponse> => {
    const res = await fetch(`${API_BASE}/evidence/${id}/validate`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to trigger validation');
    return res.json();
  },

  validateEvidenceFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/evidence/validate`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Validation failed' }));
      throw new Error(err.detail || 'Validation failed');
    }
    return res.json();
  },

  uploadEvidence: async (file: File, caseId: number = 1, fileTypeOverride?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('case_id', caseId.toString());
    if (fileTypeOverride) {
      formData.append('file_type_override', fileTypeOverride);
    }
    const res = await fetch(`${API_BASE}/evidence/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail || 'Upload failed');
    }
    return res.json();
  },

  getEvidenceDashboardStats: async (caseId: number = 1): Promise<EvidenceDashboardStats> => {
    const res = await fetch(`${API_BASE}/evidence/dashboard-stats?case_id=${caseId}`);
    if (!res.ok) throw new Error('Failed to fetch evidence dashboard statistics');
    return res.json();
  },

  // Entities
  getEntities: async (caseId: number = 1, type?: string, risk?: string, search?: string): Promise<Entity[]> => {
    const params = new URLSearchParams();
    if (type && type !== 'ALL') params.append('entity_type', type);
    if (risk && risk !== 'ALL') params.append('risk_level', risk);
    if (search) params.append('search', search);
    
    const res = await fetch(`${API_BASE}/entities/case/${caseId}?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch entities');
    return res.json();
  },

  lookupEntity: async (value: string) => {
    const res = await fetch(`${API_BASE}/entities/lookup/${encodeURIComponent(value)}`);
    if (!res.ok) throw new Error('Failed to lookup entity');
    return res.json();
  },

  // Transactions
  getTransactions: async (caseId: number = 1, sender?: string, receiver?: string, minAmount?: number): Promise<Transaction[]> => {
    const params = new URLSearchParams();
    if (sender) params.append('sender', sender);
    if (receiver) params.append('receiver', receiver);
    if (minAmount) params.append('min_amount', minAmount.toString());

    const res = await fetch(`${API_BASE}/transactions/case/${caseId}?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch transactions');
    return res.json();
  },

  getTransactionChains: async (caseId: number = 1) => {
    const res = await fetch(`${API_BASE}/transactions/case/${caseId}/chains`);
    if (!res.ok) throw new Error('Failed to fetch transaction chains');
    return res.json();
  },

  // Network Graph
  getNetworkGraph: async (caseId: number = 1): Promise<NetworkGraphData> => {
    const res = await fetch(`${API_BASE}/network/case/${caseId}`);
    if (!res.ok) throw new Error('Failed to fetch network graph');
    return res.json();
  },

  findFraudPath: async (source: string, target: string) => {
    const res = await fetch(`${API_BASE}/network/fraud-path`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, target }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Path not found' }));
      throw new Error(err.detail || 'Path not found');
    }
    return res.json();
  },

  // Timeline
  getTimeline: async (caseId: number = 1, type?: string, risk?: string): Promise<TimelineEvent[]> => {
    const params = new URLSearchParams();
    if (type && type !== 'ALL') params.append('event_type', type);
    if (risk && risk !== 'ALL') params.append('risk_level', risk);
    
    const res = await fetch(`${API_BASE}/timeline/case/${caseId}?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch timeline');
    return res.json();
  },

  // Risk
  getRiskAnalysis: async (caseId: number = 1) => {
    const res = await fetch(`${API_BASE}/risk/case/${caseId}/analysis`);
    if (!res.ok) throw new Error('Failed to fetch risk analysis');
    return res.json();
  },

  // AI Assistant
  queryAssistant: async (caseId: number, query: string): Promise<AIQueryResponse> => {
    const res = await fetch(`${API_BASE}/ai-assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_id: caseId, query }),
    });
    if (!res.ok) throw new Error('Failed to query assistant');
    return res.json();
  },

  // Reports
  getCaseReport: async (caseId: number = 1) => {
    const res = await fetch(`${API_BASE}/reports/case/${caseId}/full`);
    if (!res.ok) throw new Error('Failed to generate report');
    return res.json();
  },
};
