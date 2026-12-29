import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  ShieldAlert,
  ArrowRight,
  Smartphone,
  CreditCard,
  Radio,
  X,
  TrendingDown,
  TrendingUp,
  Network,
  Send,
} from 'lucide-react';
import { RiskBadge } from '../components/common/RiskBadge';
import { Entity } from '../types';
import { api } from '../services/api';

export const EntitiesPage: React.FC = () => {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedRisk, setSelectedRisk] = useState<string>('ALL');

  // Resolution modal
  const [activeResolution, setActiveResolution] = useState<any | null>(null);
  const [loadingResolution, setLoadingResolution] = useState<boolean>(false);

  useEffect(() => {
    loadEntities();
  }, [selectedType, selectedRisk]);

  const loadEntities = async () => {
    try {
      setLoading(true);
      const data = await api.getEntities(1, selectedType, selectedRisk, searchTerm);
      setEntities(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadEntities();
  };

  const handleInspect = async (entityVal: string) => {
    try {
      setLoadingResolution(true);
      const res = await api.lookupEntity(entityVal);
      setActiveResolution(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingResolution(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            Entity Relationship Explorer & Resolution
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Search, filter, and inspect correlated accounts, phone numbers, IMEI/MAC addresses, and UPI IDs.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="cyber-card p-4 flex flex-col md:flex-row items-center gap-3">
        <form onSubmit={handleSearch} className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search entity value (e.g., A002, IMEI001, 9876543210)..."
            className="w-full bg-dark-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
          />
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-dark-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Entity Types</option>
            <option value="ACCOUNT">Bank Account</option>
            <option value="PHONE">Phone Number</option>
            <option value="IMEI">IMEI</option>
            <option value="MAC">MAC Address</option>
            <option value="UPI">UPI ID</option>
          </select>

          <select
            value={selectedRisk}
            onChange={(e) => setSelectedRisk(e.target.value)}
            className="bg-dark-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH">High / Critical</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Entity Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {entities.map((ent) => (
          <div
            key={ent.id}
            className="cyber-card p-5 border-slate-800 bg-dark-900/90 space-y-3 hover:border-slate-700 transition-all cursor-pointer"
            onClick={() => handleInspect(ent.value)}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-dark-950 border border-slate-800 text-slate-400">
                  {ent.entity_type}
                </span>
                <h3 className="text-base font-bold text-slate-100 font-mono mt-1">{ent.value}</h3>
              </div>
              <RiskBadge level={ent.risk_level} score={ent.risk_score} />
            </div>

            <div className="space-y-1 pt-1 min-h-[44px]">
              {ent.risk_reasons.length > 0 ? (
                ent.risk_reasons.slice(0, 2).map((r, i) => (
                  <p key={i} className="text-[11px] text-rose-300/80 flex items-start gap-1">
                    <span className="text-rose-500">•</span>
                    <span>{r}</span>
                  </p>
                ))
              ) : (
                <p className="text-[11px] text-slate-500 italic">No adverse risk indicators triggered</p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono text-[10px]">CASE-2026-001</span>
              <span className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium">
                Resolution Tree <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Entity Resolution Modal */}
      {activeResolution && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                    {activeResolution.entity_type} RESOLUTION
                  </span>
                  <RiskBadge level={activeResolution.risk_level} score={activeResolution.risk_score} />
                </div>
                <h3 className="text-xl font-bold text-slate-100 font-mono">{activeResolution.entity_value}</h3>
              </div>
              <button
                onClick={() => setActiveResolution(null)}
                className="p-1.5 rounded-lg bg-dark-950 border border-slate-800 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Risk Factors */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase font-mono">Risk Factors Breakdown:</h4>
              <div className="p-3.5 bg-dark-950 rounded-xl border border-slate-800 space-y-1.5 text-xs">
                {activeResolution.risk_reasons?.length > 0 ? (
                  activeResolution.risk_reasons.map((r: string, idx: number) => (
                    <p key={idx} className="text-rose-300 flex items-start gap-1.5">
                      <span className="text-rose-500 font-bold">•</span>
                      <span>{r}</span>
                    </p>
                  ))
                ) : (
                  <p className="text-emerald-400">No adverse risk rules triggered.</p>
                )}
              </div>
            </div>

            {/* Resolution Cross-Source Tree */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase font-mono">Correlated Hardware & Accounts:</h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Associated Phone Numbers</span>
                  <p className="font-mono text-slate-200">
                    {activeResolution.resolution_tree?.connected_phone_numbers?.join(', ') || 'None'}
                  </p>
                </div>
                <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Linked Hardware IMEI</span>
                  <p className="font-mono text-purple-400">
                    {activeResolution.resolution_tree?.associated_imeis?.join(', ') || 'None'}
                  </p>
                </div>
                <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Linked Hardware MAC</span>
                  <p className="font-mono text-cyan-400">
                    {activeResolution.resolution_tree?.associated_mac_addresses?.join(', ') || 'None'}
                  </p>
                </div>
                <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Associated UPI / Accounts</span>
                  <p className="font-mono text-amber-400">
                    {activeResolution.resolution_tree?.associated_accounts?.join(', ') || 'None'}
                  </p>
                </div>
              </div>
            </div>

            {/* Transaction Ledger */}
            {activeResolution.financial_summary && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase font-mono">Financial Transactions:</h4>
                <div className="space-y-2 text-xs">
                  {activeResolution.financial_summary.incoming_transactions?.map((tx: any, i: number) => (
                    <div key={i} className="p-2.5 bg-dark-950 rounded-lg border border-emerald-500/20 text-emerald-300 flex justify-between">
                      <span>Received from {tx.from} ({tx.upi_id || ''})</span>
                      <strong className="font-mono">₹{tx.amount.toLocaleString('en-IN')}</strong>
                    </div>
                  ))}
                  {activeResolution.financial_summary.outgoing_transactions?.map((tx: any, i: number) => (
                    <div key={i} className="p-2.5 bg-dark-950 rounded-lg border border-rose-500/20 text-rose-300 flex justify-between">
                      <span>Sent to {tx.to} ({tx.upi_id || ''})</span>
                      <strong className="font-mono">₹{tx.amount.toLocaleString('en-IN')}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-3">
              <Link
                to="/network-graph"
                className="px-4 py-2 bg-sky-500 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5"
              >
                <Network className="w-4 h-4" />
                View in Network Graph
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
