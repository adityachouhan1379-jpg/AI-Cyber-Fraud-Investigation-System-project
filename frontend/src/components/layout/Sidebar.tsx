import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderSearch,
  FileSpreadsheet,
  Users,
  ArrowRightLeft,
  Network,
  Clock,
  ShieldAlert,
  Bot,
  FileText,
  Settings,
  Shield,
  Radio,
  ChevronRight,
} from 'lucide-react';

const navigationItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard, badge: 'Live' },
  { name: 'Investigations', path: '/investigations', icon: FolderSearch, count: 1 },
  { name: 'Evidence Ingestion', path: '/evidence', icon: FileSpreadsheet, badge: '3 Files' },
  { name: 'Entity Explorer', path: '/entities', icon: Users },
  { name: 'Transactions', path: '/transactions', icon: ArrowRightLeft },
  { name: 'Network Graph', path: '/network-graph', icon: Network, highlight: true },
  { name: 'Timeline', path: '/timeline', icon: Clock },
  { name: 'Risk Analysis', path: '/risk-analysis', icon: ShieldAlert, badge: 'Rule-Engine' },
  { name: 'AI Assistant', path: '/ai-assistant', icon: Bot, badge: 'Grounded' },
  { name: 'Reports', path: '/reports', icon: FileText },
  { name: 'Settings', path: '/settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-dark-900 border-r border-slate-800/80 flex flex-col h-screen select-none sticky top-0 z-30">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/20 to-blue-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400 shadow-lg shadow-sky-500/10">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-slate-100 tracking-wide flex items-center gap-1.5">
              CYBERFRAUD<span className="text-sky-400">AI</span>
            </h1>
            <p className="text-[11px] font-mono text-slate-400">INTEL INVESTIGATOR</p>
          </div>
        </div>
      </div>

      {/* Active Case Badge */}
      <div className="px-4 py-3 border-b border-slate-800/60 bg-dark-950/40">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
          <span className="uppercase font-semibold tracking-wider">Active Case</span>
          <span className="flex items-center gap-1 text-emerald-400 font-mono">
            <Radio className="w-3 h-3 animate-pulse" /> ONLINE
          </span>
        </div>
        <div className="bg-dark-850 border border-slate-800 rounded-lg p-2 flex items-center justify-between group hover:border-slate-700 transition-colors">
          <div className="truncate">
            <p className="text-xs font-semibold text-slate-200 font-mono truncate">CASE-2026-001</p>
            <p className="text-[10px] text-slate-400 truncate">Multi-Hop UPI Fraud</p>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 font-bold border border-red-500/30">
            CRITICAL
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                <span>{item.name}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono group-hover:border-slate-700">
                    {item.badge}
                  </span>
                )}
                {item.count !== undefined && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-400 font-bold">
                    {item.count}
                  </span>
                )}
              </div>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Profile / System Status */}
      <div className="p-3 border-t border-slate-800/80 bg-dark-950/40">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-dark-850 border border-slate-800/80">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs">
            INV
          </div>
          <div className="flex-1 truncate">
            <p className="text-xs font-semibold text-slate-200">Investigator Portal</p>
            <p className="text-[10px] text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Engine Active
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};
