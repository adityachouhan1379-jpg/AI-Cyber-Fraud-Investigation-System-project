import React from 'react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const getStyles = () => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
      case 'VALIDATED':
      case 'COMPLETED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'UNDER_REVIEW':
      case 'PROCESSING':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'FAILED':
      case 'SUSPENDED':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'RESOLVED':
      case 'CLOSED':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border uppercase tracking-wider ${getStyles()} ${className}`}
    >
      {status?.replace('_', ' ')}
    </span>
  );
};
