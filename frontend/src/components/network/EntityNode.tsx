import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import {
  CreditCard,
  Phone,
  Smartphone,
  Radio,
  Send,
  UserCheck,
  AlertOctagon,
  ShieldAlert,
} from 'lucide-react';

export interface EntityNodeData {
  id: string;
  label: string;
  type: string;
  riskScore: number;
  riskLevel: string;
  riskReasons: string[];
  isHighlighted?: boolean;
  isInPath?: boolean;
  onSelect?: (id: string) => void;
}

const getEntityIcon = (type: string, id: string) => {
  if (id.startsWith('V')) return <UserCheck className="w-4 h-4 text-emerald-400" />;
  if (id === 'A003') return <AlertOctagon className="w-4 h-4 text-rose-400" />;
  switch (type?.toUpperCase()) {
    case 'ACCOUNT':
      return <CreditCard className="w-4 h-4 text-amber-400" />;
    case 'PHONE':
      return <Phone className="w-4 h-4 text-sky-400" />;
    case 'IMEI':
    case 'DEVICE':
      return <Smartphone className="w-4 h-4 text-purple-400" />;
    case 'MAC':
      return <Radio className="w-4 h-4 text-cyan-400" />;
    case 'UPI':
      return <Send className="w-4 h-4 text-indigo-400" />;
    default:
      return <CreditCard className="w-4 h-4 text-slate-400" />;
  }
};

const getRoleSubtitle = (type: string, id: string) => {
  if (id === 'V001') return 'Victim Account';
  if (id === 'A001') return 'Layer 1 Mule';
  if (id === 'A002') return 'Intermediary Mule';
  if (id === 'A003') return 'Cash-out Endpoint';
  if (type === 'PHONE') return 'Suspect Line';
  if (type === 'IMEI') return 'Hardware IMEI';
  if (type === 'MAC') return 'Hardware MAC';
  if (type === 'UPI') return 'Virtual Payment';
  return type;
};

export const EntityNode: React.FC<NodeProps<EntityNodeData>> = memo(({ data, selected }) => {
  const isHighRisk = data.riskScore >= 70 || data.riskLevel === 'CRITICAL' || data.riskLevel === 'HIGH';
  const isMedRisk = data.riskScore >= 40 && !isHighRisk;

  const getBorderColor = () => {
    if (data.isInPath) return 'border-amber-400 ring-2 ring-amber-400/40 shadow-lg shadow-amber-500/20';
    if (selected) return 'border-sky-400 ring-2 ring-sky-400/50 shadow-lg shadow-sky-500/30';
    if (isHighRisk) return 'border-red-500/60 shadow-md shadow-red-500/10 hover:border-red-400';
    if (isMedRisk) return 'border-amber-500/50 hover:border-amber-400';
    return 'border-slate-800 hover:border-slate-700';
  };

  const getHeaderBg = () => {
    if (data.isInPath) return 'bg-amber-500/20';
    if (isHighRisk) return 'bg-red-500/15';
    if (isMedRisk) return 'bg-amber-500/15';
    return 'bg-dark-950/80';
  };

  return (
    <div
      className={`min-w-[180px] max-w-[220px] rounded-xl bg-dark-900 border transition-all duration-200 overflow-hidden text-slate-100 ${getBorderColor()}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-sky-400 !w-2.5 !h-2.5 !border-dark-950" />
      <Handle type="target" position={Position.Left} id="left" className="!bg-sky-400 !w-2.5 !h-2.5 !border-dark-950" />

      {/* Node Header */}
      <div className={`p-2.5 flex items-center justify-between border-b border-slate-800/80 ${getHeaderBg()}`}>
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-dark-950/90 border border-slate-800">
            {getEntityIcon(data.type, data.label)}
          </div>
          <div>
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 block leading-none">
              {data.type}
            </span>
            <span className="text-[10px] text-slate-400 font-medium leading-none">
              {getRoleSubtitle(data.type, data.label)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <span
            className={`w-2 h-2 rounded-full ${
              isHighRisk
                ? 'bg-red-500 animate-pulse'
                : isMedRisk
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
          />
          <span className="text-[10px] font-mono font-bold text-slate-300">
            {data.riskScore}
          </span>
        </div>
      </div>

      {/* Node Body */}
      <div className="p-2.5 bg-dark-900/90 space-y-1">
        <p className="font-mono font-bold text-xs text-slate-100 truncate tracking-tight">{data.label}</p>
        
        {data.riskReasons && data.riskReasons.length > 0 && (
          <p className="text-[10px] text-rose-300/90 line-clamp-1 leading-tight">
            ⚠️ {data.riskReasons[0].replace(/^\+\d+:\s*/, '')}
          </p>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-amber-400 !w-2.5 !h-2.5 !border-dark-950" />
      <Handle type="source" position={Position.Right} id="right" className="!bg-amber-400 !w-2.5 !h-2.5 !border-dark-950" />
    </div>
  );
});
