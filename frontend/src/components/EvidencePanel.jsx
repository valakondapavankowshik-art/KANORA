import React, { useEffect, useState } from 'react';
import {
  FileText,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  X,
  CheckCircle2,
  BookOpen,
  Table2,
  Sparkles,
  Bookmark,
} from 'lucide-react';
import { api } from '../api/client';

/**
 * Right-side collapsible Source Evidence & Interactive PDF Preview Panel.
 * Clicking any citation inside chat jumps straight to the exact page,
 * highlights the matching section & table, and lets users toggle between
 * Structured Evidence View and Real PDF Embed View.
 */
export default function EvidencePanel({
  isOpen,
  onClose,
  selectedPage = 12,
  onSelectPage,
  activeCitation = null,
  citations = [],
  mobileSheet = false,
}) {
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('structured'); // 'structured' | 'pdf'

  const pageNum = Math.min(29, Math.max(2, selectedPage || 12));

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    setLoading(true);
    setError('');
    api
      .getPage(pageNum)
      .then((data) => {
        if (alive) setPageData(data);
      })
      .catch((err) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isOpen, pageNum]);

  if (!isOpen) return null;

  const pdfPageIndex = pageData?.pdf_index || pageNum - 1;

  const content = (
    <div className="flex flex-col h-full bg-cream-soft">
      {/* Header */}
      <div className="px-4 py-3 border-b-[1.5px] border-charcoal flex items-center justify-between gap-2 bg-yellow-soft/60 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-lavender border-[1.5px] border-charcoal flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-cream-soft" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-charcoal leading-tight truncate">
              Source Evidence
            </h3>
            <p className="text-[11px] font-mono text-muted truncate">
              KLH_Document.pdf · p. {pageNum}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl border border-charcoal/30 hover:border-charcoal hover:bg-cream transition-colors text-charcoal"
          title="Close evidence panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode toggle & Page jumper */}
      <div className="px-4 py-2.5 border-b border-charcoal/15 flex items-center justify-between gap-2 shrink-0 bg-cream-soft">
        <div className="inline-flex rounded-full border-[1.5px] border-charcoal bg-cream p-0.5">
          <button
            onClick={() => setViewMode('structured')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
              viewMode === 'structured' ? 'bg-charcoal text-cream-soft' : 'text-ink'
            }`}
          >
            Page View
          </button>
          <button
            onClick={() => setViewMode('pdf')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
              viewMode === 'pdf' ? 'bg-charcoal text-cream-soft' : 'text-ink'
            }`}
          >
            PDF Embed
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectPage(Math.max(2, pageNum - 1))}
            disabled={pageNum <= 2}
            className="p-1 rounded-lg border border-charcoal/30 hover:bg-yellow-soft disabled:opacity-30"
            title="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-bold px-1.5 text-charcoal">
            {pageNum}/29
          </span>
          <button
            onClick={() => onSelectPage(Math.min(29, pageNum + 1))}
            disabled={pageNum >= 29}
            className="p-1 rounded-lg border border-charcoal/30 hover:bg-yellow-soft disabled:opacity-30"
            title="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active citation chips */}
      {citations.length > 0 && (
        <div className="px-4 py-2 border-b border-charcoal/15 bg-lavender-soft/40 flex gap-1.5 overflow-x-auto shrink-0">
          {citations.slice(0, 6).map((c, idx) => {
            const active = c.page_number === pageNum && (!activeCitation || activeCitation.section === c.section);
            return (
              <button
                key={`${c.chunk_id}-${idx}`}
                onClick={() => onSelectPage(c.page_number, c)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border border-charcoal transition-colors ${
                  active ? 'bg-lavender text-cream-soft' : 'bg-cream-soft text-charcoal hover:bg-yellow-soft'
                }`}
              >
                p. {c.page_number}
              </button>
            );
          })}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeCitation && activeCitation.page_number === pageNum && (
          <div className="p-3 rounded-2xl bg-green-soft border-[1.5px] border-charcoal">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-charcoal mb-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-green shrink-0" />
              Matched Citation · {activeCitation.section}
            </div>
            <p className="text-xs text-ink leading-relaxed">
              {activeCitation.snippet}
            </p>
            {activeCitation.score !== undefined && (
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
                <span className="px-2 py-0.5 rounded-full bg-cream-soft border border-charcoal/30">
                  Hybrid: {activeCitation.score}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cream-soft border border-charcoal/30">
                  BM25: {activeCitation.bm25_score}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cream-soft border border-charcoal/30">
                  TF-IDF: {activeCitation.tfidf_cosine}
                </span>
              </div>
            )}
          </div>
        )}

        {viewMode === 'pdf' ? (
          <div className="rounded-2xl overflow-hidden border-[1.5px] border-charcoal bg-white h-[520px] flex flex-col">
            <iframe
              key={pdfPageIndex}
              src={`${api.pdfUrl(false)}#page=${pdfPageIndex}`}
              title={`KLH_Document.pdf page ${pageNum}`}
              className="w-full flex-1"
            />
          </div>
        ) : loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-6 bg-cream-deep rounded-xl w-3/4" />
            <div className="h-24 bg-cream-deep rounded-2xl" />
            <div className="h-32 bg-cream-deep rounded-2xl" />
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-blush-soft border-[1.5px] border-charcoal text-sm text-charcoal">
            {error}
          </div>
        ) : pageData ? (
          <>
            <div className="p-4 rounded-2xl bg-white border-[1.5px] border-charcoal shadow-pill">
              <div className="flex items-center justify-between text-[10px] font-mono text-muted pb-2 mb-3 border-b border-charcoal/15">
                <span>Y25 B.Tech. AI & DS</span>
                <span className="font-bold text-charcoal">Page {pageData.page_number}</span>
              </div>
              <h4 className="font-display font-bold text-base text-charcoal mb-3">
                {pageData.title}
              </h4>

              <div className="space-y-3">
                {(pageData.sections || []).map((sec, idx) => {
                  const isHighlighted =
                    activeCitation &&
                    activeCitation.page_number === pageNum &&
                    sec.heading.toLowerCase().includes((activeCitation.section || '').toLowerCase().slice(0, 14));
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border transition-colors ${
                        isHighlighted
                          ? 'bg-yellow-soft border-[1.5px] border-charcoal'
                          : 'bg-cream-soft/70 border-charcoal/15'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-orange mb-1.5">
                        {isHighlighted && <Sparkles className="w-3.5 h-3.5 text-charcoal shrink-0" />}
                        <span>{sec.heading}</span>
                      </div>
                      <p className="text-[12.5px] leading-relaxed text-ink whitespace-pre-line">
                        {sec.content}
                      </p>
                    </div>
                  );
                })}
              </div>

              {(pageData.tables || []).map((tbl, tIdx) => (
                <div key={tIdx} className="mt-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-charcoal mb-2">
                    <Table2 className="w-3.5 h-3.5 text-lavender" />
                    Table: {tbl.name}
                  </div>
                  <div className="overflow-x-auto rounded-xl border-[1.5px] border-charcoal">
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-charcoal text-cream-soft">
                          {tbl.headers.map((h, hi) => (
                            <th key={hi} className="text-left p-2 font-bold border-r border-cream-soft/20 last:border-0">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tbl.rows.map((row, ri) => (
                          <tr key={ri} className={ri % 2 === 0 ? 'bg-cream-soft' : 'bg-white'}>
                            {row.map((cell, ci) => (
                              <td key={ci} className="p-2 border-t border-r border-charcoal/15 last:border-r-0 text-ink align-top">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Footer actions */}
      <div className="px-4 py-3 border-t-[1.5px] border-charcoal/15 flex items-center gap-2 shrink-0 bg-cream-soft">
        <button
          type="button"
          onClick={() =>
            api.addBookmark({
              kind: 'regulation_page',
              title: pageData?.title || `KLH_Document.pdf Page ${pageNum}`,
              subtitle: activeCitation?.section || 'Official Y25 Regulations',
              page_number: pageNum,
            })
          }
          title="Bookmark this page"
          className="p-2 rounded-full bg-yellow-soft border-[1.5px] border-charcoal hover:bg-yellow transition-colors"
        >
          <Bookmark className="w-3.5 h-3.5 text-charcoal" />
        </button>
        <a
          href={`${api.pdfUrl(false)}#page=${pdfPageIndex}`}
          target="_blank"
          rel="noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold bg-cream border-[1.5px] border-charcoal hover:bg-yellow-soft transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open PDF
        </a>
        <a
          href={api.pdfUrl(true)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold bg-charcoal text-cream-soft border-[1.5px] border-charcoal hover:bg-orange transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download
        </a>
      </div>
    </div>
  );

  if (mobileSheet) {
    return (
      <div className="fixed inset-0 z-50 flex items-end xl:hidden bg-charcoal/40 backdrop-blur-[2px]">
        <div className="w-full h-[88vh] rounded-t-3xl overflow-hidden border-t-[2px] border-charcoal shadow-2xl">
          {content}
        </div>
      </div>
    );
  }

  return (
    <aside className="hidden xl:flex flex-col w-[380px] 2xl:w-[420px] shrink-0 h-screen sticky top-0 border-l-[1.5px] border-charcoal z-20">
      {content}
    </aside>
  );
}
