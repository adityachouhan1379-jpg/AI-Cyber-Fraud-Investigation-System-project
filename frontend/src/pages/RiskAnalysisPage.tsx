import React, { useEffect, useState } from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, Scale, HelpCircle } from 'lucide-react';
import { RiskBadge } from '../components/common/RiskBadge';
import { api } from '../services/api';

export const RiskAnalysisPage: React.FC = () => {
  const [riskData, setRiskData] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getRiskAnalysis(1)
      .then(setRiskData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          Explainable Risk Scoring Engine
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Transparent multi-signal fraud scoring rules. Every risk score is strictly backed by measurable forensic factors.
        </p>
      </div>

      {/* Rules Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="cyber-card p-4 border-slate-800 space-y-1">
          <span className="text-[10px] uppercase font-mono text-slate-500">Rule R-01</span>
          <p className="text-xs font-bold text-slate-200">Intermediary Mule Siphon</p>
          <p className="text-[11px] text-rose-400 font-mono font-bold">+25 pts</p>
          <p className="text-[11px] text-slate-400">Account receives and forwards funds in multi-hop route.</p>
        </div>

        <div className="cyber-card p-4 border-slate-800 space-y-1">
          <span className="text-[10px] uppercase font-mono text-slate-500">Rule R-02</span>
          <p className="text-xs font-bold text-slate-200">Rapid Fund Velocity</p>
          <p className="text-[11px] text-rose-400 font-mono font-bold">+20 pts</p>
          <p className="text-[11px] text-slate-400">Fund pass-through completed within &lt; 10 minutes interval.</p>
        </div>

        <div className="cyber-card p-4 border-slate-800 space-y-1">
          <span className="text-[10px] uppercase font-mono text-slate-500">Rule R-03</span>
          <p className="text-xs font-bold text-slate-200">Shared IMEI Infrastructure</p>
          <p className="text-[11px] text-amber-400 font-mono font-bold">+20 pts</p>
          <p className="text-[11px] text-slate-400">IMEI shared across 2 or more active phone lines.</p>
        </div>

        <div className="cyber-card p-4 border-slate-800 space-y-1">
          <span className="text-[10px] uppercase font-mono text-slate-500">Rule R-04</span>
          <p className="text-xs font-bold text-slate-200">Shared MAC Cluster</p>
          <p className="text-[11px] text-amber-400 font-mono font-bold">+15 pts</p>
          <p className="text-[11px] text-slate-400">MAC address shared across multiple phone numbers.</p>
        </div>
      </div>

      {/* Evaluated Entity Breakdown Table */}
      <div className="cyber-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200">Scored Entities & Factor Explanations</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Entity</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Risk Score</th>
                <th className="p-3.5">Classification</th>
                <th className="p-3.5">Contributing Forensic Factors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {riskData?.all_profiles?.map((p: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-3.5 font-bold text-slate-100">{p.entity}</td>
                  <td className="p-3.5 text-slate-400">{p.type}</td>
                  <td className="p-3.5 font-bold font-mono text-sky-400">{p.score} / 100</td>
                  <td className="p-3.5">
                    <RiskBadge level={p.level} />
                  </td>
                  <td className="p-3.5">
                    {p.reasons.length > 0 ? (
                      <div className="space-y-1">
                        {p.reasons.map((r: string, rIdx: number) => (
                          <div key={rIdx} className="text-[11px] text-rose-300 flex items-center gap-1.5 font-sans">
                            <span className="text-rose-500 font-bold">•</span>
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-500 italic font-sans">Baseline level</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
