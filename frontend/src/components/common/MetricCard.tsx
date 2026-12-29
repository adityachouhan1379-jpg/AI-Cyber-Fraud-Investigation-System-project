import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  accentColor?: 'blue' | 'red' | 'amber' | 'emerald' | 'purple' | 'cyan';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentColor = 'blue',
}) => {
  const getColors = () => {
    switch (accentColor) {
      case 'red':
        return {
          iconBg: 'bg-red-500/10 text-red-400 border-red-500/20',
          glow: 'hover:border-red-500/40 hover:shadow-red-500/10',
          accent: 'text-red-400',
        };
      case 'amber':
        return {
          iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          glow: 'hover:border-amber-500/40 hover:shadow-amber-500/10',
          accent: 'text-amber-400',
        };
      case 'emerald':
        return {
          iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          glow: 'hover:border-emerald-500/40 hover:shadow-emerald-500/10',
          accent: 'text-emerald-400',
        };
      case 'purple':
        return {
          iconBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
          glow: 'hover:border-purple-500/40 hover:shadow-purple-500/10',
          accent: 'text-purple-400',
        };
      case 'cyan':
        return {
          iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          glow: 'hover:border-cyan-500/40 hover:shadow-cyan-500/10',
          accent: 'text-cyan-400',
        };
      default:
        return {
          iconBg: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
          glow: 'hover:border-sky-500/40 hover:shadow-sky-500/10',
          accent: 'text-sky-400',
        };
    }
  };

  const colors = getColors();

  return (
    <div className={`cyber-card p-5 shadow-lg relative overflow-hidden transition-all ${colors.glow}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-2xl font-bold mt-1.5 text-slate-100 font-mono tracking-tight">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-xl border ${colors.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {trend && (
        <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center gap-1.5 text-xs">
          <span
            className={`font-semibold ${trend.isPositive ? 'text-emerald-400' : 'text-red-400'}`}
          >
            {trend.value}
          </span>
          <span className="text-slate-500">vs baseline</span>
        </div>
      )}
    </div>
  );
};
