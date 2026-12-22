import React, { useState } from 'react';
import {
  ShieldCheck,
  Play,
  Search,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Database,
} from 'lucide-react';
import { api } from '../api/client';

export default function VerificationCenter({ stats, onSelectCitation }) {
  const [audit, setAudit] = useState(null);
  const [running, setRunning] = useState(false);
  const [probeQ, setProbeQ] = useState('Under absolute grading, what letter grade does 72% get?');
  const [probeRes, setProbeRes] = useState(null);
  const [probing, setProbing] = useState(false);

  const runAll = async () => {
    setRunning(true);
    try {
      const res = await api.runTestQueries();
      setAudit(res);
    } finally {
      setRunning(false);
    }
  };

  const runProbe = async (e) => {
    e.preventDefault();
    if (!probeQ.trim()) return;
    setProbing(true);
    try {
      const res = await api.retrieve(probeQ, 6);
      setProbeRes(res);
    } finally {
      setProbing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-blush-soft p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-charcoal" />
            Evidence Verification & Command Center
          </h2>
          <p className="text-sm text-ink/85 mt-1">
            Live audit runner for all 10 official GENesis AI 1.0 faculty queries, out-of-scope guards, and hybrid BM25 + TF-IDF chunk scores.
          </p>
        </div>

        <button
          type="button"
          onClick={runAll}
          disabled={running}
          className="editorial-pill px-5 py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          {running ? 'Running Live Audit…' : 'Run All 10 Faculty Queries'}
        </button>
      </div>

      {/* Live Index Telemetry */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="editorial-card bg-cream-soft p-4">
          <div className="text-[10px] font-bold uppercase text-muted">Document Pages</div>
          <div className="font-display font-extrabold text-3xl text-charcoal mt-1">{stats?.pages ?? 28}</div>
          <div className="text-[11px] font-mono text-muted">Printed pp. {stats?.page_range ?? '2–29'}</div>
        </div>
        <div className="editorial-card bg-cream-soft p-4">
          <div className="text-[10px] font-bold uppercase text-muted">Indexed Chunks</div>
          <div className="font-display font-extrabold text-3xl text-orange mt-1">{stats?.chunks ?? '—'}</div>
          <div className="text-[11px] font-mono text-muted">{stats?.table_chunks ?? 0} table chunks</div>
        </div>
        <div className="editorial-card bg-cream-soft p-4">
          <div className="text-[10px] font-bold uppercase text-muted">Vocabulary Terms</div>
          <div className="font-display font-extrabold text-3xl text-lavender mt-1">{stats?.vocab_size ?? '—'}</div>
          <div className="text-[11px] font-mono text-muted">BM25 + TF-IDF</div>
        </div>
        <div className="editorial-card bg-cream-soft p-4">
          <div className="text-[10px] font-bold uppercase text-muted">Synthesis Engine</div>
          <div className="font-display font-bold text-sm text-charcoal mt-2 leading-tight">
            {stats?.provider?.label || 'Local Grounded RAG'}
          </div>
        </div>
      </div>

      {/* Audit Results */}
      {audit && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="editorial-card bg-green-soft p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-charcoal/80">Official 10 Queries</div>
                <div className="font-display font-extrabold text-4xl text-charcoal">
                  {audit.passed} / {audit.total} PASS
                </div>
              </div>
              <CheckCircle2 className="w-10 h-10 text-charcoal" />
            </div>
            <div className="editorial-card bg-yellow-soft p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-charcoal/80">Out-of-Scope Rejection</div>
                <div className="font-display font-extrabold text-4xl text-charcoal">
                  {audit.oos_passed} / {audit.oos_total} PASS
                </div>
              </div>
              <ShieldCheck className="w-10 h-10 text-charcoal" />
            </div>
          </div>

          <div className="space-y-3">
            {audit.results.map((r) => (
              <div key={r.id} className="editorial-card bg-cream-soft p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-charcoal text-cream-soft">
                      Q{r.id}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-cream border border-charcoal">
                      {r.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-muted">
                      conf {Math.round(r.confidence * 100)}% · cited pp. [{r.cited_pages.join(', ')}]
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border border-charcoal inline-flex items-center gap-1 ${
                        r.status === 'PASS' ? 'bg-green-soft' : 'bg-yellow-soft'
                      }`}
                    >
                      {r.status === 'PASS' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      {r.status}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-bold text-charcoal">{r.query}</p>
                <p className="text-xs text-ink whitespace-pre-line leading-relaxed bg-white p-3 rounded-xl border border-charcoal/15">
                  {r.answer.replace(/\*\*/g, '').replace(/\*/g, '')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {r.citations.slice(0, 4).map((c, ci) => (
                    <button
                      key={ci}
                      type="button"
                      onClick={() => onSelectCitation(c, r.citations)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-lavender-soft border border-charcoal text-[11px] font-bold hover:bg-yellow-soft"
                    >
                      <BookOpen className="w-3 h-3" /> p.{c.page_number} · {c.section.slice(0, 26)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Hybrid Chunk Retrieval Inspector */}
      <div className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-charcoal flex items-center gap-2">
          <Database className="w-5 h-5 text-lavender" />
          Live Chunk Retrieval Inspector
        </h3>
        <form onSubmit={runProbe} className="flex items-center gap-2 p-1.5 rounded-full editorial-input shadow-pill">
          <Search className="w-4 h-4 text-muted ml-2 shrink-0" />
          <input
            type="text"
            value={probeQ}
            onChange={(e) => setProbeQ(e.target.value)}
            className="flex-1 bg-transparent text-sm text-charcoal focus:outline-none min-w-0"
            placeholder="Inspect retrieved chunks for any query…"
          />
          <button type="submit" disabled={probing} className="px-4 py-2 rounded-full bg-charcoal text-cream-soft text-xs font-bold">
            {probing ? 'Probing…' : 'Inspect'}
          </button>
        </form>

        {probeRes && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-full bg-green-soft border border-charcoal font-bold">
                in_scope: {String(probeRes.is_in_scope)}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-cream border border-charcoal">
                max_bm25: {probeRes.max_bm25}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-cream border border-charcoal">
                max_cosine: {probeRes.max_cosine}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-cream border border-charcoal">
                coverage: {probeRes.coverage}
              </span>
            </div>

            {(probeRes.all_candidates || []).map((ch, i) => (
              <div key={ch.chunk_id} className="p-3.5 rounded-2xl bg-white border border-charcoal/25 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-bold text-charcoal">
                    #{i + 1} · {ch.chunk_id} · [{ch.chunk_type}] · {ch.section} (p.{ch.page_number})
                  </span>
                  <span className="text-orange font-bold">
                    Hybrid {ch.hybrid_score} | BM25 {ch.bm25_score} | Cos {ch.tfidf_cosine}
                  </span>
                </div>
                <p className="text-xs text-ink leading-relaxed line-clamp-3">{ch.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
