import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Upload, Download, Table2, FileText, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';

export default function PdfExplorer({ onOpenPdf, onIndexUpdated }) {
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState(16);
  const [pageDetail, setPageDetail] = useState(null);
  const [searchQ, setSearchQ] = useState('');
  const [searchHits, setSearchHits] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api.listPages().then(setPages).catch(() => {});
  }, []);

  useEffect(() => {
    api.getPage(selectedPage).then(setPageDetail).catch(() => {});
  }, [selectedPage]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQ.trim()) {
      setSearchHits(null);
      return;
    }
    const res = await api.searchDocs(searchQ);
    setSearchHits(res.results);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStatus('');
    try {
      const res = await api.uploadPdf(file);
      setUploadStatus(`Indexed "${res.filename}" (${res.pages} pages, +${res.chunks_added} chunks).`);
      if (onIndexUpdated) onIndexUpdated();
    } catch (err) {
      setUploadStatus(`Upload error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-blush-soft p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-charcoal" />
            Interactive PDF Knowledge Explorer
          </h2>
          <p className="text-sm text-ink/85 mt-1">
            Explore all 28 indexed pages & tables of <span className="font-mono font-bold">KLH_Document.pdf</span>, search live, or index an extra PDF.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="editorial-pill px-4 py-2 bg-cream-soft text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-yellow-soft">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Indexing…' : 'Upload PDF'}
            <input type="file" accept="application/pdf" className="hidden" onChange={handleUpload} />
          </label>
          <a href={api.pdfUrl(true)} className="editorial-pill px-4 py-2 bg-charcoal text-cream-soft text-xs font-bold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Download PDF
          </a>
        </div>
      </div>

      {uploadStatus && (
        <div className="p-3.5 rounded-2xl bg-green-soft border-[1.5px] border-charcoal text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green shrink-0" /> {uploadStatus}
        </div>
      )}

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex items-center gap-2 p-2 rounded-full editorial-input shadow-pill">
        <Search className="w-4 h-4 text-muted ml-2 shrink-0" />
        <input
          type="text"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          placeholder="Search inside KLH_Document.pdf (e.g., condonation, 72, impersonation, MOOCs)…"
          className="flex-1 bg-transparent text-sm text-charcoal focus:outline-none min-w-0"
        />
        {searchHits && (
          <button
            type="button"
            onClick={() => {
              setSearchQ('');
              setSearchHits(null);
            }}
            className="text-xs font-bold text-muted px-2 hover:text-charcoal"
          >
            Clear
          </button>
        )}
        <button type="submit" className="px-4 py-2 rounded-full bg-orange text-cream-soft text-xs font-bold border border-charcoal">
          Search
        </button>
      </form>

      {searchHits && (
        <div className="editorial-card bg-yellow-soft/60 p-4 space-y-2">
          <div className="text-xs font-bold text-charcoal">
            Found {searchHits.length} matching page(s) for "{searchQ}"
          </div>
          <div className="flex flex-wrap gap-2">
            {searchHits.map((h) => (
              <button
                key={h.page_number}
                type="button"
                onClick={() => setSelectedPage(h.page_number)}
                className="px-3 py-1.5 rounded-full bg-cream-soft border border-charcoal text-xs font-bold hover:bg-white"
              >
                p.{h.page_number}: {h.title.slice(0, 32)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Page TOC */}
        <div className="lg:col-span-4 editorial-card bg-cream-soft p-3 max-h-[540px] overflow-y-auto space-y-1.5">
          {pages.map((p) => (
            <button
              key={p.page_number}
              type="button"
              onClick={() => setSelectedPage(p.page_number)}
              className={`w-full text-left p-2.5 rounded-2xl border transition-colors flex items-start justify-between gap-2 ${
                selectedPage === p.page_number
                  ? 'bg-orange text-cream-soft border-charcoal shadow-pill'
                  : 'bg-cream border-transparent hover:border-charcoal/25 hover:bg-yellow-soft/60'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{p.title}</div>
                <div className={`text-[10px] mt-0.5 ${selectedPage === p.page_number ? 'text-cream/90' : 'text-muted'}`}>
                  {p.table_count > 0 ? `${p.table_count} table(s) · ` : ''}
                  {p.sections.length} section(s)
                </div>
              </div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-cream-soft text-charcoal border border-charcoal shrink-0">
                p.{p.page_number}
              </span>
            </button>
          ))}
        </div>

        {/* Page Viewer */}
        <div className="lg:col-span-8 editorial-card bg-white p-5 sm:p-6 max-h-[540px] overflow-y-auto space-y-4">
          {pageDetail ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-charcoal/15">
                <div>
                  <span className="text-[11px] font-mono font-bold text-orange">
                    KLH_Document.pdf · Printed Page {pageDetail.page_number}
                  </span>
                  <h3 className="font-display font-bold text-xl text-charcoal mt-0.5">
                    {pageDetail.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPdf(pageDetail.page_number)}
                  className="editorial-pill px-3 py-1.5 bg-lavender-soft text-xs font-bold inline-flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" /> Side Panel
                </button>
              </div>

              {(pageDetail.sections || []).map((sec, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-cream-soft/70 border border-charcoal/15">
                  <div className="font-display font-bold text-sm text-orange mb-1">{sec.heading}</div>
                  <p className="text-[13px] leading-relaxed text-ink whitespace-pre-line">{sec.content}</p>
                </div>
              ))}

              {(pageDetail.tables || []).map((tbl, ti) => (
                <div key={ti} className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-charcoal">
                    <Table2 className="w-4 h-4 text-lavender" />
                    Table: {tbl.name}
                  </div>
                  <div className="overflow-x-auto rounded-2xl border-[1.5px] border-charcoal">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-charcoal text-cream-soft">
                          {tbl.headers.map((h, hi) => (
                            <th key={hi} className="p-2.5 text-left font-bold border-r border-cream-soft/20 last:border-0">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tbl.rows.map((r, ri) => (
                          <tr key={ri} className={ri % 2 === 0 ? 'bg-cream-soft' : 'bg-white'}>
                            {r.map((c, ci) => (
                              <td key={ci} className="p-2.5 border-t border-r border-charcoal/15 last:border-r-0 text-ink align-top">{c}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="text-sm text-muted py-12 text-center">Select a page to inspect.</div>
          )}
        </div>
      </div>
    </div>
  );
}
