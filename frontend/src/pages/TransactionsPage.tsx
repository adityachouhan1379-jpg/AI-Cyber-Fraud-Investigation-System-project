import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, GitFork, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { RiskBadge } from '../components/common/RiskBadge';
import { Transaction } from '../types';
import { api } from '../services/api';

export const TransactionsPage: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chains, setChains] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    Promise.all([
      api.getTransactions(1),
      api.getTransactionChains(1),
    ])
      .then(([txs, chs]) => {
        setTransactions(txs);
        setChains(chs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <ArrowRightLeft className="w-5 h-5 text-amber-400" />
          Transaction Correlation & Money Flow
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Trace multi-hop fund layering, hop velocities, intermediate conduit accounts, and cash-out endpoints.
        </p>
      </div>

      {/* Multi-hop Chain Visualization Banner */}
      <div className="cyber-card p-5 border-amber-500/20 bg-gradient-to-r from-dark-900 to-dark-850 space-y-3">
        <div className="flex items-center gap-2">
          <GitFork className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold text-slate-200">Reconstructed Multi-Hop Laundering Chains</h3>
        </div>

        {chains.map((c, i) => (
          <div key={i} className="p-4 rounded-lg bg-dark-950/80 border border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {c.chain.map((acc: string, idx: number) => (
                <React.Fragment key={idx}>
                  <div
                    className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold ${
                      idx === 0
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                        : idx === c.chain.length - 1
                        ? 'bg-red-500/10 text-red-400 border-red-500/30'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    <span className="text-[10px] block opacity-60">
                      {idx === 0 ? 'VICTIM' : idx === c.chain.length - 1 ? 'CASHOUT' : `MULE ${idx}`}
                    </span>
                    {acc}
                  </div>
                  {idx < c.chain.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-slate-600 animate-pulse" />
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-400 pt-2 border-t border-slate-900">
              <span>Hops: <strong className="text-slate-200">{c.hops}</strong></span>
              <span>Origin: <strong className="text-blue-400">{c.origin}</strong></span>
              <span>Intermediaries: <strong className="text-amber-400">{c.intermediaries.join(', ')}</strong></span>
              <span>Endpoint: <strong className="text-red-400">{c.destination}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="cyber-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200">Transaction Logs ({transactions.length})</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Tx ID</th>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Sender</th>
                <th className="p-3.5">Receiver</th>
                <th className="p-3.5">UPI ID</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Hop</th>
                <th className="p-3.5">Risk Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-3.5 text-sky-400 font-bold">{tx.transaction_id || `TX-${tx.id}`}</td>
                  <td className="p-3.5 text-slate-400">{new Date(tx.timestamp).toLocaleString()}</td>
                  <td className="p-3.5 text-slate-200">{tx.sender_account}</td>
                  <td className="p-3.5 text-amber-300 font-bold">{tx.receiver_account}</td>
                  <td className="p-3.5 text-slate-400">{tx.upi_id || '—'}</td>
                  <td className="p-3.5 text-slate-100 font-bold">₹{tx.amount.toLocaleString('en-IN')}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-dark-950 border border-slate-800 text-slate-300">
                      Hop {tx.hop_level}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <RiskBadge level={tx.risk_score >= 70 ? 'HIGH' : tx.risk_score >= 40 ? 'MEDIUM' : 'LOW'} score={tx.risk_score} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
