import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, Sparkles, ShieldCheck, FileCheck, Terminal, Network, ArrowRight, ShieldAlert, Users } from 'lucide-react';
import { api } from '../services/api';
import { AIQueryResponse } from '../types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
  entities?: string[];
  followups?: string[];
}

export const AIAssistantPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Hello Investigator. I am your AI Cyber Fraud Investigation Copilot. I have indexed the case evidence (CDR call logs, Core Banking UPI transactions, Device/IMEI records for CASE-2026-001).\n\nAsk me any case question grounded strictly on the evidence.',
      sources: ['cdr.csv', 'transactions.csv', 'device_data.csv'],
      entities: ['V001', 'A001', 'A002', 'A003', 'IMEI001', 'MAC001'],
      followups: [
        'Why is A002 considered high risk?',
        'Show the transaction path from V001 to A003',
        'Which accounts are connected to A002?',
        'What suspicious activity occurred within 20 minutes?',
        'Summarize this investigation',
      ],
    },
  ]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || query;
    if (!text.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setQuery('');
    setLoading(true);

    try {
      const res: AIQueryResponse = await api.queryAssistant(1, text);
      const botMsg: Message = {
        role: 'assistant',
        content: res.answer,
        sources: res.evidence_sources,
        entities: res.entities_referenced,
        followups: res.suggested_followups,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Error: Could not retrieve grounded analysis for this query.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Bot className="w-5 h-5 text-sky-400" />
          AI Case Investigation Copilot
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Ask questions grounded strictly on ingested forensic evidence. Answers reference verified entities, timestamps, and transactions.
        </p>
      </div>

      {/* Suggested Inquiries Toolbar */}
      <div className="cyber-card p-3 bg-dark-900 border-slate-800 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Fast Inquiries:
        </span>
        <button
          onClick={() => handleSend('Why is A002 considered high risk?')}
          className="px-2.5 py-1 rounded bg-dark-950 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xs transition-all font-mono"
        >
          Why is A002 high risk?
        </button>
        <button
          onClick={() => handleSend('Show the transaction path from V001 to A003')}
          className="px-2.5 py-1 rounded bg-dark-950 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xs transition-all font-mono"
        >
          Path V001 → A003
        </button>
        <button
          onClick={() => handleSend('Which accounts are connected to A002?')}
          className="px-2.5 py-1 rounded bg-dark-950 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xs transition-all font-mono"
        >
          Connected to A002
        </button>
        <button
          onClick={() => handleSend('What suspicious activity occurred within 20 minutes?')}
          className="px-2.5 py-1 rounded bg-dark-950 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xs transition-all font-mono"
        >
          Activity in 20 mins
        </button>
      </div>

      {/* Chat Container */}
      <div className="cyber-card p-6 border-slate-800 flex flex-col h-[650px] shadow-2xl">
        {/* Messages List */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl p-4 rounded-xl text-xs leading-relaxed space-y-3 ${
                  msg.role === 'user'
                    ? 'bg-sky-500 text-slate-950 font-semibold rounded-br-none'
                    : 'bg-dark-950 border border-slate-800 text-slate-200 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-line font-sans">{msg.content}</div>

                {/* Referenced Entities Chips */}
                {msg.entities && msg.entities.length > 0 && msg.role === 'assistant' && (
                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-slate-400 font-bold uppercase">Referenced Entities:</span>
                    {msg.entities.map((ent, eIdx) => (
                      <Link
                        key={eIdx}
                        to={`/entities?search=${ent}`}
                        className="px-1.5 py-0.5 rounded bg-dark-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-mono flex items-center gap-1 transition-colors"
                      >
                        {ent} →
                      </Link>
                    ))}
                  </div>
                )}

                {/* Evidence Sources */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-900 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-slate-500 font-bold uppercase">Evidence Grounding:</span>
                    {msg.sources.map((src, sIdx) => (
                      <span key={sIdx} className="px-1.5 py-0.5 rounded bg-dark-900 border border-slate-800 text-sky-400 font-mono">
                        {src}
                      </span>
                    ))}
                  </div>
                )}

                {/* Suggested Follow-ups */}
                {msg.followups && msg.followups.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Suggested Inquiries:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.followups.map((f, fIdx) => (
                        <button
                          key={fIdx}
                          onClick={() => handleSend(f)}
                          className="px-2.5 py-1 rounded-md bg-dark-900 hover:bg-slate-800 border border-slate-750 text-sky-300 text-[11px] transition-all text-left"
                        >
                          {f} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-sky-400 font-mono pl-11">
              <Sparkles className="w-4 h-4 animate-spin" />
              Grounded AI Engine Querying Forensic Datasets...
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="pt-4 border-t border-slate-800 flex items-center gap-3"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask question: e.g., 'Why is A002 considered high risk?', 'Show transaction path from V001 to A003'..."
            className="flex-1 bg-dark-950 border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-all shadow-md"
          >
            <Send className="w-3.5 h-3.5" />
            Query
          </button>
        </form>
      </div>
    </div>
  );
};
