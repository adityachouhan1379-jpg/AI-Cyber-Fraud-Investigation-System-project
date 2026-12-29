import React, { useEffect, useState } from 'react';
import { FileText, Download, Printer, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

export const ReportsPage: React.FC = () => {
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getCaseReport(1)
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            Automated Forensic Intelligence Dossier
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Export-ready forensic intelligence report synthesized from multi-source evidence.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-dark-800 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition-all"
        >
          <Printer className="w-4 h-4" />
          Print / Export PDF
        </button>
      </div>

      {/* Dossier Document Sheet */}
      <div className="bg-dark-900 border border-slate-800 rounded-xl p-8 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-800 pb-5 flex items-start justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-widest text-sky-400 font-bold">
              OFFICIAL CYBER FRAUD INTELLIGENCE REPORT
            </span>
            <h3 className="text-xl font-bold text-slate-100 mt-1">
              {report?.case_overview?.title || 'Operation ShadowHop'}
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Ref: {report?.report_id || 'REP-CASE-2026-001'} • Generated: {new Date().toLocaleDateString()}
            </p>
          </div>

          <span className="px-3 py-1 rounded bg-red-500/10 text-red-400 border border-red-500/30 text-xs font-bold font-mono">
            {report?.case_overview?.risk_level || 'CRITICAL'} RISK
          </span>
        </div>

        {/* Executive Summary */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase font-mono font-bold text-slate-400 tracking-wider">
            1. Executive Forensic Summary
          </h4>
          <p className="text-xs text-slate-300 leading-relaxed bg-dark-950 p-4 rounded-lg border border-slate-850">
            {report?.executive_summary}
          </p>
        </div>

        {/* Reconstructed Fraud Flow */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase font-mono font-bold text-slate-400 tracking-wider">
            2. Reconstructed Money Flow Path
          </h4>
          <div className="p-4 rounded-lg bg-dark-950 border border-slate-850 space-y-2 text-xs">
            <p className="font-mono text-amber-400 font-bold">
              {report?.fraud_path?.path?.join(' → ') || 'V001 → A001 → A002 → A003'}
            </p>
            <p className="text-[11px] text-slate-400">
              Total Siphon Volume: <strong>₹{report?.fraud_path?.total_amount?.toLocaleString('en-IN') || '143,000'}</strong> across 3 layered hops.
            </p>
          </div>
        </div>

        {/* High Risk Entities */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase font-mono font-bold text-slate-400 tracking-wider">
            3. Flagged Priority Entities
          </h4>
          <div className="space-y-2">
            {report?.high_risk_entities?.map((ent: any, idx: number) => (
              <div key={idx} className="p-3 bg-dark-950 rounded-lg border border-slate-850 text-xs flex justify-between items-start">
                <div>
                  <span className="font-mono font-bold text-slate-200">{ent.entity} ({ent.type})</span>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-rose-300">
                    {ent.reasons.map((r: string, rIdx: number) => (
                      <li key={rIdx}>• {r}</li>
                    ))}
                  </ul>
                </div>
                <span className="font-mono text-rose-400 font-bold">{ent.risk_score}/100</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendations */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <h4 className="text-xs uppercase font-mono font-bold text-slate-400 tracking-wider">
            4. Recommended Law Enforcement / Banking Interventions
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {report?.recommendations?.map((rec: string, idx: number) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
