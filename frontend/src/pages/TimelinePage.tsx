import React, { useEffect, useState } from 'react';
import { Clock, Filter, Phone, ArrowRightLeft, Smartphone, AlertTriangle } from 'lucide-react';
import { RiskBadge } from '../components/common/RiskBadge';
import { TimelineEvent } from '../types';
import { api } from '../services/api';

export const TimelinePage: React.FC = () => {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getTimeline(1)
      .then(setEvents)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'TRANSACTION':
        return <ArrowRightLeft className="w-4 h-4 text-amber-400" />;
      case 'CALL':
        return <Phone className="w-4 h-4 text-sky-400" />;
      case 'DEVICE_CHANGE':
        return <Smartphone className="w-4 h-4 text-purple-400" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Clock className="w-5 h-5 text-sky-400" />
          Chronological Forensic Timeline
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Unified timestamped sequence combining CDR voice calls, UPI transaction flows, and hardware device activity.
        </p>
      </div>

      <div className="cyber-card p-6 border-slate-800 space-y-6">
        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
          {events.map((ev) => (
            <div key={ev.id} className="relative flex items-start gap-4 group">
              {/* Event node dot */}
              <div
                className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-dark-950 flex items-center justify-center ${
                  ev.risk_level === 'CRITICAL' || ev.risk_level === 'HIGH'
                    ? 'bg-red-500'
                    : ev.risk_level === 'MEDIUM'
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
                }`}
              />

              <div className="flex-1 bg-dark-950/80 border border-slate-800 group-hover:border-slate-700 p-4 rounded-xl transition-all space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded bg-dark-900 border border-slate-800">
                      {getEventIcon(ev.event_type)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-100">{ev.title}</h4>
                      <span className="text-[10px] uppercase font-mono text-slate-500">{ev.event_type} EVENT</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">
                      {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <RiskBadge level={ev.risk_level} />
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{ev.description}</p>

                {ev.amount && (
                  <div className="pt-2 border-t border-slate-900 text-xs font-mono">
                    <span className="text-slate-400">Transaction Amount: </span>
                    <strong className="text-amber-400">₹{ev.amount.toLocaleString('en-IN')}</strong>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
