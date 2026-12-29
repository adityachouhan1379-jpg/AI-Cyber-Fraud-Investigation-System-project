import React from 'react';
import { Settings, Sliders, Database, Shield, Bell } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Settings className="w-5 h-5 text-sky-400" />
          Platform & Analytics Configuration
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Adjust risk scoring weights, correlation thresholds, and external API connectors.
        </p>
      </div>

      <div className="cyber-card p-6 border-slate-800 space-y-6">
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-800">
            <Sliders className="w-4 h-4 text-sky-400" />
            Risk Engine Thresholds
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5 p-3 bg-dark-950 rounded-lg border border-slate-800">
              <label className="font-semibold text-slate-300">Intermediary Mule Weight</label>
              <input
                type="number"
                defaultValue={25}
                className="w-full bg-dark-900 border border-slate-750 rounded p-2 text-slate-100 font-mono"
              />
            </div>
            <div className="space-y-1.5 p-3 bg-dark-950 rounded-lg border border-slate-800">
              <label className="font-semibold text-slate-300">Rapid Velocity Interval (mins)</label>
              <input
                type="number"
                defaultValue={10}
                className="w-full bg-dark-900 border border-slate-750 rounded p-2 text-slate-100 font-mono"
              />
            </div>
            <div className="space-y-1.5 p-3 bg-dark-950 rounded-lg border border-slate-800">
              <label className="font-semibold text-slate-300">Shared IMEI Flag Points</label>
              <input
                type="number"
                defaultValue={20}
                className="w-full bg-dark-900 border border-slate-750 rounded p-2 text-slate-100 font-mono"
              />
            </div>
            <div className="space-y-1.5 p-3 bg-dark-950 rounded-lg border border-slate-800">
              <label className="font-semibold text-slate-300">Shared MAC Flag Points</label>
              <input
                type="number"
                defaultValue={15}
                className="w-full bg-dark-900 border border-slate-750 rounded p-2 text-slate-100 font-mono"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-800">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-800">
            <Database className="w-4 h-4 text-emerald-400" />
            Active Database & Storage
          </h3>
          <div className="p-4 bg-dark-950 rounded-lg border border-slate-800 text-xs font-mono space-y-1 text-slate-300">
            <p>Database Engine: SQLite (Local Forensic Storage) / Postgres Ready</p>
            <p>Data Path: /fraud-investigation-platform/data/</p>
            <p>Indexed Datasets: cdr.csv, transactions.csv, device_data.csv</p>
          </div>
        </div>
      </div>
    </div>
  );
};
