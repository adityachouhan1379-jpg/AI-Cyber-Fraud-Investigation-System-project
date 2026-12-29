import React, { useEffect, useState, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileText,
  RefreshCw,
  Eye,
  ShieldCheck,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  Database,
  BarChart2,
  AlertOctagon,
  FileCheck,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { EvidenceFile, ValidationQualityResponse, DatasetPreviewResponse } from '../types';
import { api } from '../services/api';

export const EvidencePage: React.FC = () => {
  const [evidenceList, setEvidenceList] = useState<EvidenceFile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview Modal State
  const [previewData, setPreviewData] = useState<DatasetPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [activePreviewEvidence, setActivePreviewEvidence] = useState<EvidenceFile | null>(null);
  const [previewSearch, setPreviewSearch] = useState<string>('');
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [previewPageSize, setPreviewPageSize] = useState<number>(10);
  const [previewSortBy, setPreviewSortBy] = useState<string | undefined>(undefined);
  const [previewSortAsc, setPreviewSortAsc] = useState<boolean>(true);

  // Quality Panel Modal State
  const [qualityData, setQualityData] = useState<ValidationQualityResponse | null>(null);
  const [qualityLoading, setQualityLoading] = useState<boolean>(false);
  const [activeQualityEvidence, setActiveQualityEvidence] = useState<EvidenceFile | null>(null);

  useEffect(() => {
    loadEvidence();
  }, []);

  const loadEvidence = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const data = await api.getEvidence(1);
      setEvidenceList(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load evidence datasets from server.');
    } finally {
      setLoading(false);
    }
  };

  // Upload Handling
  const handleFileUpload = async (file: File) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setErrorMessage(`Unsupported file format '${file.name}'. Only forensic CSV files are permitted.`);
      return;
    }

    try {
      setUploading(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      const res = await api.uploadEvidence(file, 1);
      setSuccessMessage(res.message || `Dataset '${file.name}' ingested and validated with ${res.quality_score}% quality score.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadEvidence();
    } catch (err: any) {
      setErrorMessage(err.message || 'Dataset upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // Data Preview Handling
  const openDataPreview = async (ev: EvidenceFile, page = 1, search = previewSearch, sortBy = previewSortBy, sortAsc = previewSortAsc) => {
    try {
      setActivePreviewEvidence(ev);
      setPreviewLoading(true);
      const res = await api.getEvidencePreview(ev.id, page, previewPageSize, search, sortBy, sortAsc);
      setPreviewData(res);
      setPreviewPage(page);
    } catch (err: any) {
      setErrorMessage(`Failed to load data preview for ${ev.filename}: ${err.message}`);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePreviewSort = (colName: string) => {
    if (!activePreviewEvidence) return;
    const newSortAsc = previewSortBy === colName ? !previewSortAsc : true;
    setPreviewSortBy(colName);
    setPreviewSortAsc(newSortAsc);
    openDataPreview(activePreviewEvidence, 1, previewSearch, colName, newSortAsc);
  };

  const handlePreviewSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (activePreviewEvidence) {
      openDataPreview(activePreviewEvidence, 1, previewSearch, previewSortBy, previewSortAsc);
    }
  };

  // Data Quality Validation Handling
  const openQualityPanel = async (ev: EvidenceFile, revalidate = false) => {
    try {
      setActiveQualityEvidence(ev);
      setQualityLoading(true);
      let res: ValidationQualityResponse;
      if (revalidate) {
        res = await api.triggerEvidenceValidation(ev.id);
        await loadEvidence();
      } else {
        res = await api.getEvidenceQuality(ev.id);
      }
      setQualityData(res);
    } catch (err: any) {
      setErrorMessage(`Quality assessment failed for ${ev.filename}: ${err.message}`);
    } finally {
      setQualityLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
            Evidence Ingestion Center & Data Quality
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Ingest heterogeneous cyber-fraud evidence files (CDR, Core Banking Transactions, Device/IMEI records) with automated schema validation.
          </p>
        </div>

        <button
          onClick={loadEvidence}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 bg-dark-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg text-xs font-semibold transition-all shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Datasets
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-8 text-center space-y-3 transition-all ${
          dragActive
            ? 'border-sky-400 bg-sky-500/10 shadow-lg shadow-sky-500/10'
            : 'border-slate-750 hover:border-sky-500/40 bg-dark-900/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          className="hidden"
        />

        <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-400 mx-auto flex items-center justify-center border border-sky-500/20">
          <Upload className={`w-6 h-6 ${uploading ? 'animate-bounce' : ''}`} />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-200">
            {uploading ? 'Ingesting and validating forensic evidence...' : 'Drop evidence files here or click to browse'}
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Supported datasets: <strong>CDR CSV</strong> (Caller/Receiver/IMEI), <strong>Transactions CSV</strong> (Sender/Receiver/Amount), <strong>Device CSV</strong> (Phone/IMEI/MAC).
          </p>
        </div>

        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md"
          >
            {uploading ? 'Processing File...' : 'Browse Files'}
          </button>
          <span className="text-[11px] text-slate-500 font-mono">Max size: 25 MB</span>
        </div>
      </div>

      {/* Dataset Cards Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Database className="w-4 h-4 text-sky-400" />
          Ingested Forensic Datasets ({evidenceList.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {evidenceList.map((file) => {
            const quality = file.metadata_info?.quality_score ?? 100.0;
            const columnsCount = file.metadata_info?.columns?.length ?? (file.file_type === 'CDR' ? 6 : file.file_type === 'TRANSACTIONS' ? 6 : 4);

            return (
              <div
                key={file.id}
                className="cyber-card p-5 border-slate-800 bg-dark-900 space-y-4 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-dark-950 border border-slate-800 text-sky-400">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-100 font-mono">{file.filename}</h4>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                          {file.file_type === 'CDR'
                            ? 'CDR DATA'
                            : file.file_type === 'TRANSACTIONS'
                            ? 'TRANSACTION DATA'
                            : 'DEVICE DATA'}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={file.status} />
                  </div>

                  {/* Core Dataset Metrics */}
                  <div className="grid grid-cols-3 gap-2 p-3 bg-dark-950 rounded-xl border border-slate-850 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Records</p>
                      <p className="font-bold text-slate-200 font-mono mt-0.5">{file.record_count.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Columns</p>
                      <p className="font-bold text-slate-200 font-mono mt-0.5">{columnsCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Data Quality</p>
                      <p className="font-bold text-emerald-400 font-mono mt-0.5">{quality.toFixed(1)}%</p>
                    </div>
                  </div>
                </div>

                {/* Card Actions: [VIEW DATA] [VALIDATE] */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => openDataPreview(file)}
                    className="w-full py-2 bg-dark-950 hover:bg-slate-800 border border-slate-750 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-400" />
                    VIEW DATA
                  </button>

                  <button
                    onClick={() => openQualityPanel(file, true)}
                    className="w-full py-2 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-400 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    VALIDATE
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Data Preview Modal */}
      {activePreviewEvidence && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-800 rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-dark-950">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded bg-dark-900 border border-slate-800 text-sky-400">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-100 font-mono">{activePreviewEvidence.filename}</h3>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                      {activePreviewEvidence.file_type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Showing first 50 rows • {previewData?.total_rows ?? 0} total records
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActivePreviewEvidence(null)}
                className="p-2 rounded-lg bg-dark-900 border border-slate-800 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Sort Controls */}
            <div className="p-4 border-b border-slate-800 bg-dark-900 flex flex-wrap items-center justify-between gap-3">
              <form onSubmit={handlePreviewSearch} className="flex-1 max-w-md relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={previewSearch}
                  onChange={(e) => setPreviewSearch(e.target.value)}
                  placeholder="Search in dataset records..."
                  className="w-full bg-dark-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
                />
              </form>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 font-mono">Rows per page:</span>
                <select
                  value={previewPageSize}
                  onChange={(e) => {
                    const newSize = Number(e.target.value);
                    setPreviewPageSize(newSize);
                    if (activePreviewEvidence) {
                      api.getEvidencePreview(activePreviewEvidence.id, 1, newSize, previewSearch, previewSortBy, previewSortAsc).then(setPreviewData);
                    }
                  }}
                  className="bg-dark-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-300"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            {/* Table Area */}
            <div className="flex-1 overflow-auto p-4">
              {previewLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs font-mono text-slate-400">LOADING DATA PREVIEW...</p>
                </div>
              ) : previewData && previewData.rows.length > 0 ? (
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-dark-950 text-slate-300 uppercase font-mono text-[10px] border-b border-slate-800 select-none">
                      <tr>
                        <th className="p-3 w-12 text-slate-500">#</th>
                        {previewData.columns.map((col) => (
                          <th
                            key={col.name}
                            onClick={() => handlePreviewSort(col.name)}
                            className="p-3 cursor-pointer hover:bg-slate-800/50 transition-colors"
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{col.name}</span>
                              <ArrowUpDown className="w-3 h-3 text-slate-500" />
                              <span className="text-[9px] text-sky-400 font-normal">({col.type})</span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {previewData.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-800/30 transition-colors">
                          <td className="p-3 text-slate-500 text-[10px]">{(previewPage - 1) * previewPageSize + rIdx + 1}</td>
                          {previewData.columns.map((col) => {
                            const val = row[col.name];
                            const isNull = val === null || val === undefined || val === '';
                            return (
                              <td key={col.name} className="p-3">
                                {isNull ? (
                                  <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 text-[10px] font-mono border border-red-500/20">
                                    NULL
                                  </span>
                                ) : (
                                  <span className="text-slate-200">{String(val)}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  No records match the current filter or search criteria.
                </div>
              )}
            </div>

            {/* Modal Footer / Pagination */}
            {previewData && (
              <div className="p-4 border-t border-slate-800 bg-dark-950 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">
                  Page {previewData.page} of {previewData.total_pages} ({previewData.total_rows} records)
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => activePreviewEvidence && openDataPreview(activePreviewEvidence, previewPage - 1)}
                    disabled={previewPage <= 1}
                    className="p-1.5 rounded bg-dark-900 border border-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => activePreviewEvidence && openDataPreview(activePreviewEvidence, previewPage + 1)}
                    disabled={previewPage >= previewData.total_pages}
                    className="p-1.5 rounded bg-dark-900 border border-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Data Quality Modal */}
      {qualityData && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
            {/* Quality Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold text-sky-400 uppercase">
                    DATA QUALITY ASSESSMENT
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      qualityData.quality_score >= 90
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : qualityData.quality_score >= 70
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : 'bg-red-500/15 text-red-400 border-red-500/30'
                    }`}
                  >
                    {qualityData.quality_score}% ACCURACY
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-100 font-mono">{qualityData.filename}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{qualityData.dataset_name}</p>
              </div>

              <button
                onClick={() => setQualityData(null)}
                className="p-2 rounded-lg bg-dark-950 border border-slate-800 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quality Stats Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
              <div className="p-3 bg-dark-950 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Records</span>
                <strong className="font-mono text-slate-200 text-sm mt-0.5 block">{qualityData.records}</strong>
              </div>
              <div className="p-3 bg-dark-950 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Valid</span>
                <strong className="font-mono text-emerald-400 text-sm mt-0.5 block">{qualityData.valid_records}</strong>
              </div>
              <div className="p-3 bg-dark-950 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Invalid</span>
                <strong className={`font-mono text-sm mt-0.5 block ${qualityData.invalid_records > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                  {qualityData.invalid_records}
                </strong>
              </div>
              <div className="p-3 bg-dark-950 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Duplicates</span>
                <strong className="font-mono text-slate-300 text-sm mt-0.5 block">{qualityData.duplicates}</strong>
              </div>
              <div className="p-3 bg-dark-950 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Missing</span>
                <strong className={`font-mono text-sm mt-0.5 block ${qualityData.missing_values > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                  {qualityData.missing_values}
                </strong>
              </div>
              <div className="p-3 bg-dark-950 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Quality</span>
                <strong className="font-mono text-cyan-400 text-sm mt-0.5 block">{qualityData.quality_score}%</strong>
              </div>
            </div>

            {/* Validation Errors or Clean Notes */}
            {qualityData.validation_errors.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Validation Observations:
                </p>
                <ul className="list-disc list-inside space-y-0.5 pl-1 text-[11px]">
                  {qualityData.validation_errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Dataset schema is 100% compliant and ready for forensic analysis.</span>
              </div>
            )}

            {/* Column-by-Column Breakdown Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase font-mono">Column Quality Breakdown:</h4>
              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-dark-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="p-3">Column</th>
                      <th className="p-3">Missing</th>
                      <th className="p-3">Invalid</th>
                      <th className="p-3">Expected Type</th>
                      <th className="p-3">Inferred Type</th>
                      <th className="p-3">Sample Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {qualityData.column_breakdown.map((col, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-3 font-bold text-slate-100">{col.column}</td>
                        <td className="p-3">
                          <span className={col.missing_count > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                            {col.missing_count}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={col.invalid_count > 0 ? 'text-rose-400 font-bold' : 'text-slate-500'}>
                            {col.invalid_count}
                          </span>
                        </td>
                        <td className="p-3 text-sky-400 font-sans text-[11px]">{col.expected_type}</td>
                        <td className="p-3 text-slate-400">{col.inferred_type}</td>
                        <td className="p-3 text-slate-300 truncate max-w-[140px]">{col.sample_value || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quality Modal Footer */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setQualityData(null)}
                className="px-4 py-2 bg-dark-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold text-xs rounded-lg transition-colors"
              >
                Close Quality Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
