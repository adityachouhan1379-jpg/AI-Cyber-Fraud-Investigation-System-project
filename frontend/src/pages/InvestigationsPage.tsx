import React, { useEffect, useState } from 'react';
import { FolderSearch, Plus, ShieldAlert, Calendar, Users, ArrowRightLeft, FileCheck } from 'lucide-react';
import { RiskBadge } from '../components/common/RiskBadge';
import { StatusBadge } from '../components/common/StatusBadge';
import { Case } from '../types';
import { api } from '../services/api';

export const InvestigationsPage: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getCases()
      .then(setCases)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <FolderSearch className="w-5 h-5 text-sky-400" />
            Case Management Hub
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage multi-source cyber fraud cases, evidence dossiers, and investigator assignments.
          </p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg shadow-md transition-all">
          <Plus className="w-4 h-4" />
          Create New Investigation Case
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cases.map((c) => (
          <div
            key={c.id}
            className="cyber-card p-6 border-slate-800 bg-dark-900/90 space-y-4 hover:border-sky-500/40 transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-bold text-sky-400">{c.case_number}</span>
                <h3 className="text-base font-bold text-slate-100 mt-1 group-hover:text-sky-300 transition-colors">
                  {c.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <RiskBadge level={c.risk_level} />
                <StatusBadge status={c.status} />
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{c.description}</p>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs">
              <div className="p-2 bg-dark-950 rounded border border-slate-800 text-center">
                <p className="text-slate-500 text-[10px] uppercase">Entities</p>
                <p className="font-bold text-slate-200 font-mono mt-0.5">{c.entity_count ?? 7}</p>
              </div>
              <div className="p-2 bg-dark-950 rounded border border-slate-800 text-center">
                <p className="text-slate-500 text-[10px] uppercase">Transactions</p>
                <p className="font-bold text-slate-200 font-mono mt-0.5">{c.transaction_count ?? 3}</p>
              </div>
              <div className="p-2 bg-dark-950 rounded border border-slate-800 text-center">
                <p className="text-slate-500 text-[10px] uppercase">Volume</p>
                <p className="font-bold text-amber-400 font-mono mt-0.5">₹{(c.total_amount ?? 143000).toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Lead: {c.lead_investigator}</span>
              <span>Updated: {new Date(c.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
