import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Users,
  ArrowRightLeft,
  Smartphone,
  AlertTriangle,
  FolderSearch,
  Network,
  Clock,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  FileCheck,
  Layers,
  Database,
} from 'lucide-react';
import { MetricCard } from '../components/common/MetricCard';
import { RiskBadge } from '../components/common/RiskBadge';
import { StatusBadge } from '../components/common/StatusBadge';
import { DashboardSummary } from '../types';
import { api } from '../services/api';

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardSummary(1);
      setSummary(data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load dashboard:', err);
      setError(err.message || 'Failed to connect to backend server');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-mono text-slate-400">LOADING FORENSIC INTEL DASHBOARD...</p>
      </div>
    );
  }

  const evStats = summary?.evidence_stats;

  return (
    <div className="space-y-6">
      {/* Top Banner / Case Overview */}
      <div className="cyber-card p-6 border-slate-800 bg-gradient-to-r from-dark-900 via-dark-850 to-dark-900 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-full bg-gradient-to-l from-sky-500/5 to-transparent pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 text-[11px] font-mono font-bold border border-sky-500/30">
                CASE-2026-001
              </span>
              <RiskBadge level="CRITICAL" score={85} />
              <StatusBadge status="ACTIVE" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-100 tracking-tight">
              Operation ShadowHop: Multi-Stage Mule & UPI Laundering
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Coordinated cyber-fraud chain tracing victim V001 fund dissipation through intermediary mules (A001 → A002 → A003) and shared hardware infrastructure.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/evidence"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 text-slate-950 font-semibold text-xs hover:bg-sky-400 transition-all shadow-lg shadow-sky-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Evidence Center
            </Link>
            <Link
              to="/network-graph"
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-dark-800 text-slate-200 hover:text-white border border-slate-700 font-semibold text-xs transition-all"
            >
              <Network className="w-4 h-4" />
              Network Graph
            </Link>
          </div>
        </div>
      </div>

      {/* Real Ingestion Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Evidence Files"
          value={evStats?.total_evidence_files ?? 3}
          subtitle={`Across ${evStats?.total_records ?? 9} verified records`}
          icon={FileSpreadsheet}
          accentColor="cyan"
          trend={{ value: `${evStats?.overall_quality_score ?? 100}% Quality`, isPositive: true }}
        />
        <MetricCard
          title="High-Risk Priority Entities"
          value={summary?.high_risk_entities ?? 2}
          subtitle="Intermediary mules & shared devices"
          icon={ShieldAlert}
          accentColor="red"
          trend={{ value: 'A002 Score: 85', isPositive: false }}
        />
        <MetricCard
          title="Transaction Volume"
          value={`₹${(summary?.total_transaction_value ?? 143000).toLocaleString('en-IN')}`}
          subtitle={`${evStats?.transaction_records ?? 3} multi-hop transactions`}
          icon={ArrowRightLeft}
          accentColor="amber"
          trend={{ value: '3 hops (6 min velocity)', isPositive: false }}
        />
        <MetricCard
          title="Connected Hardware"
          value={summary?.connected_devices ?? 5}
          subtitle={`${evStats?.device_records ?? 3} device mappings`}
          icon={Smartphone}
          accentColor="purple"
          trend={{ value: 'IMEI001 & MAC001 linked', isPositive: false }}
        />
      </div>

      {/* Middle Grid: Ingestion Health & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real Ingestion Breakdown Card */}
        <div className="cyber-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-slate-200">Ingested Forensic Datasets & Quality Breakdown</h3>
            </div>
            <Link to="/evidence" className="text-xs text-sky-400 hover:underline flex items-center gap-1">
              Evidence Center <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* CDR */}
            <div className="p-4 rounded-xl bg-dark-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">CDR DATA</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 font-mono font-bold">
                  VALIDATED
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono">
                <p className="text-slate-400">Records: <strong className="text-slate-200">{evStats?.cdr_records ?? 3}</strong></p>
                <p className="text-slate-400">Columns: <strong className="text-slate-200">6</strong></p>
                <p className="text-slate-400">Quality: <strong className="text-emerald-400">{evStats?.overall_quality_score ?? 100}%</strong></p>
              </div>
              <Link to="/evidence" className="text-[11px] text-sky-400 hover:underline block pt-1">
                View & Validate →
              </Link>
            </div>

            {/* Transactions */}
            <div className="p-4 rounded-xl bg-dark-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">TRANSACTIONS</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 font-mono font-bold">
                  VALIDATED
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono">
                <p className="text-slate-400">Records: <strong className="text-slate-200">{evStats?.transaction_records ?? 3}</strong></p>
                <p className="text-slate-400">Columns: <strong className="text-slate-200">6</strong></p>
                <p className="text-slate-400">Quality: <strong className="text-emerald-400">{evStats?.overall_quality_score ?? 100}%</strong></p>
              </div>
              <Link to="/evidence" className="text-[11px] text-sky-400 hover:underline block pt-1">
                View & Validate →
              </Link>
            </div>

            {/* Device Data */}
            <div className="p-4 rounded-xl bg-dark-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">DEVICE DATA</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 font-mono font-bold">
                  VALIDATED
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono">
                <p className="text-slate-400">Records: <strong className="text-slate-200">{evStats?.device_records ?? 3}</strong></p>
                <p className="text-slate-400">Columns: <strong className="text-slate-200">4</strong></p>
                <p className="text-slate-400">Quality: <strong className="text-emerald-400">{evStats?.overall_quality_score ?? 100}%</strong></p>
              </div>
              <Link to="/evidence" className="text-[11px] text-sky-400 hover:underline block pt-1">
                View & Validate →
              </Link>
            </div>
          </div>
        </div>

        {/* RECENT EVIDENCE ACTIVITY Section */}
        <div className="cyber-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-200">Recent Evidence Activity</h3>
            </div>
            <Link to="/evidence" className="text-xs text-sky-400 hover:underline">
              All Activity →
            </Link>
          </div>

          <div className="space-y-3">
            {evStats?.recent_activities?.slice(0, 4).map((act, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-dark-950 border border-slate-850 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {act.dataset}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">{act.time_ago}</span>
                </div>
                <p className="text-[11px] text-slate-400">{act.message}</p>
              </div>
            )) || (
              <p className="text-xs text-slate-500 italic">No recent ingestion logs.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Priority Suspects & Reconstructed Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Watchlist */}
        <div className="cyber-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h3 className="text-sm font-bold text-slate-200">High-Risk Entities & Intermediaries</h3>
            </div>
            <Link to="/entities" className="text-xs text-sky-400 hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {summary?.priority_entities.map((ent) => (
              <div
                key={ent.id}
                className="bg-dark-950/70 border border-slate-800 rounded-lg p-3.5 hover:border-slate-700 transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                      {ent.entity_type}
                    </span>
                    <h4 className="text-sm font-bold text-slate-100 font-mono mt-1">{ent.value}</h4>
                  </div>
                  <RiskBadge level={ent.risk_level} score={ent.risk_score} />
                </div>

                <div className="space-y-1">
                  {ent.risk_reasons.slice(0, 2).map((reason, idx) => (
                    <p key={idx} className="text-[11px] text-rose-300/80 flex items-start gap-1.5">
                      <span className="text-rose-500 font-bold">•</span>
                      <span>{reason}</span>
                    </p>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-mono">Linked: Phone & Accounts</span>
                  <Link
                    to={`/entities?search=${ent.value}`}
                    className="text-sky-400 hover:text-sky-300 font-medium"
                  >
                    Investigate →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Hop Flow Summary */}
        <div className="cyber-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-200">Reconstructed Flow</h3>
            </div>
            <Link to="/transactions" className="text-xs text-sky-400 hover:underline">
              All Flows →
            </Link>
          </div>

          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-dark-950 border border-slate-800 space-y-2 font-mono text-xs">
              <p className="text-amber-400 font-bold">V001 → A001 → A002 → A003</p>
              <div className="text-[11px] text-slate-400 space-y-0.5">
                <p>• Hops: 3 steps</p>
                <p>• Siphon Velocity: 6.0 mins</p>
                <p>• Total Amount: ₹143,000</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
