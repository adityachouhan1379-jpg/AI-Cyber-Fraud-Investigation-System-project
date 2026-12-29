import React, { useState, useEffect } from 'react';
import {
  Search,
  Bell,
  Terminal,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../services/api';

export const Header: React.FC = () => {
  const [time, setTime] = useState<string>('');
  const [health, setHealth] = useState<boolean>(true);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);

    api.checkHealth()
      .then(() => setHealth(true))
      .catch(() => setHealth(false));

    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-16 bg-dark-900/80 backdrop-blur-md border-b border-slate-800/80 px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Search and Command Bar */}
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Account ID (A002), Phone, IMEI (IMEI001), UPI, or Case ID... (Press ⌘K)"
            className="w-full bg-dark-950/80 border border-slate-800 rounded-lg pl-9 pr-12 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-mono"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 bg-dark-800 border border-slate-700 rounded">
            Ctrl K
          </kbd>
        </div>
      </div>

      {/* Right Controls & Telemetry */}
      <div className="flex items-center gap-4">
        {/* Backend Connectivity Status */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md bg-dark-950 border border-slate-800 text-xs">
          <div className={`w-2 h-2 rounded-full ${health ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-slate-400 font-mono text-[11px]">API: {health ? 'CONNECTED' : 'DISCONNECTED'}</span>
        </div>

        {/* Live Forensic Clock */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-md bg-dark-850 border border-slate-800 font-mono text-xs text-sky-400">
          <Terminal className="w-3.5 h-3.5" />
          <span>{time || '10:30:00'} UTC</span>
        </div>

        {/* Alerts Bell */}
        <button
          className="relative p-2 rounded-lg bg-dark-850 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-all"
          title="Investigation Alerts"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-dark-900 animate-ping"></span>
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-dark-900"></span>
        </button>

        {/* Quick Report Export */}
        <a
          href="/reports"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30 hover:bg-sky-500/25 text-xs font-semibold tracking-wide transition-all shadow-sm"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Export Intel
        </a>
      </div>
    </header>
  );
};
