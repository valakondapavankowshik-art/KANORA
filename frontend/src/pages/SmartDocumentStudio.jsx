import React, { useEffect, useState } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  Sparkles,
  MessageSquare,
  Highlighter,
  NotebookPen,
  GraduationCap,
  Minimize2,
  Download,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  Volume2,
  Send,
  BookOpen,
  Shield,
  RotateCw,
} from 'lucide-react';
import { api } from '../api/client';

const TABS = [
  { id: 'overview', label: 'Overview', icon: FileText },
  { id: 'summarize', label: 'Summarize', icon: Sparkles },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
  { id: 'highlights', label: 'Highlights', icon: Highlighter },
  { id: 'notes', label: 'Study Notes', icon: NotebookPen },
  { id: 'quiz', label: 'Quiz', icon: GraduationCap },
  { id: 'compress', label: 'Compress', icon: Minimize2 },
  { id: 'download', label: 'Download', icon: Download },
];

const HL_STYLES = {
  yellow: { bg: 'bg-yellow-soft', dot: 'bg-yellow', label: 'Concept' },
  green: { bg: 'bg-green-soft', dot: 'bg-green', label: 'Definition' },
  blue: { bg: 'bg-sky-soft', dot: 'bg-sky', label: 'Formula / Tech' },
  orange: { bg: 'bg-orange-soft', dot: 'bg-orange', label: 'Exam-Relevant' },
  purple: { bg: 'bg-lavender-soft', dot: 'bg-lavender', label: 'Revision' },
};

function fmtBytes(bytes) {
  if (!bytes && bytes !== 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function SmartDocumentStudio() {
  const [docs, setDocs] = useState([]);
  const [activeDocId, setActiveDocId] = useState(null);
  const [activeDoc, setActiveDoc] = useState(null);
  const [selectedForChat, setSelectedForChat] = useState([]);
  const [selectedSegIdx, setSelectedSegIdx] = useState(0);
  const [viewerMode, setViewerMode] = useState('text'); // text | pdf
  const [tab, setTab] = useState('overview');
  const [mobilePane, setMobilePane] = useState('studio'); // docs | viewer | studio

  const [uploading, setUploading] = useState(false);
  const [uploadReport, setUploadReport] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [allowExternalAi, setAllowExternalAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Summarizer state
  const [sumMode, setSumMode] = useState('medium');
  const [customWords, setCustomWords] = useState(150);
  const [sumLang, setSumLang] = useState('en');
  const [summaryRes, setSummaryRes] = useState(null);
  const [sumLoading, setSumLoading] = useState(false);

  // Notes state
  const [notesLevel, setNotesLevel] = useState('intermediate');
  const [notesRes, setNotesRes] = useState(null);
  const [notesLoading, setNotesLoading] = useState(false);

  // Highlights state
  const [highlightsRes, setHighlightsRes] = useState(null);
  const [hlLoading, setHlLoading] = useState(false);
  const [hlFilter, setHlFilter] = useState('all');

  // Chat state (isolated workspace!)
  const [chatInput, setChatInput] = useState('');
  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Quiz / Exam Prep state
  const [examMode, setExamMode] = useState('mixed');
  const [examCount, setExamCount] = useState(5);
  const [examRes, setExamRes] = useState(null);
  const [examLoading, setExamLoading] = useState(false);
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [flippedCard, setFlippedCard] = useState({});

  // Compress state
  const [compLevel, setCompLevel] = useState('standard');
  const [compRes, setCompRes] = useState(null);
  const [compLoading, setCompLoading] = useState(false);

  const [copiedKey, setCopiedKey] = useState('');
  const [exportTitle, setExportTitle] = useState('KANORA Study Notes');
  const [exportStatus, setExportStatus] = useState('');

  const refreshDocs = async (selectId = null) => {
    const list = await api.studioListDocs().catch(() => []);
    setDocs(list);
    if (selectId) {
      setActiveDocId(selectId);
    } else if (!activeDocId && list.length > 0) {
      setActiveDocId(list[0].id);
    }
    if (list.length > 0 && selectedForChat.length === 0) {
      setSelectedForChat([selectId || list[0].id]);
    }
  };

  useEffect(() => {
    refreshDocs();
    api.studioChatHistory().then((h) => setChatMsgs(h || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeDocId) {
      setActiveDoc(null);
      return;
    }
    setSummaryRes(null);
    setNotesRes(null);
    setHighlightsRes(null);
    setExamRes(null);
    setCompRes(null);
    setSelectedSegIdx(0);
    setViewerMode('text');
    api
      .studioGetDoc(activeDocId)
      .then((d) => {
        setActiveDoc(d);
        setExportTitle(`KANORA_${d.filename.replace(/\.[^.]+$/, '')}`);
      })
      .catch((err) => setErrorMsg(err.message));
  }, [activeDocId]);

  const handleFiles = async (fileList) => {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    setUploading(true);
    setErrorMsg('');
    setUploadReport([]);
    try {
      const res = await api.studioUpload(arr);
      setUploadReport(res.uploaded || []);
      const firstOk = (res.uploaded || []).find((u) => u.status === 'ready');
      await refreshDocs(firstOk?.id || null);
      if (firstOk) {
        setSelectedForChat((prev) => Array.from(new Set([...prev, firstOk.id])));
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (id) => {
    await api.studioDeleteDoc(id);
    setSelectedForChat((prev) => prev.filter((x) => x !== id));
    if (activeDocId === id) {
      setActiveDocId(null);
      setActiveDoc(null);
    }
    refreshDocs();
  };

  const handleClearAll = async () => {
    await api.studioClearDocs();
    setDocs([]);
    setActiveDocId(null);
    setActiveDoc(null);
    setSelectedForChat([]);
    setChatMsgs([]);
    setUploadReport([]);
  };

  const handleSummarize = async () => {
    if (!activeDocId) return;
    setSumLoading(true);
    setErrorMsg('');
    try {
      const res = await api.studioSummarize({
        doc_id: activeDocId,
        mode: sumMode,
        custom_words: Number(customWords) || 150,
        language: sumLang,
        allow_external_ai: allowExternalAi,
      });
      setSummaryRes(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSumLoading(false);
    }
  };

  const handleNotes = async () => {
    if (!activeDocId) return;
    setNotesLoading(true);
    setErrorMsg('');
    try {
      const res = await api.studioNotes({ doc_id: activeDocId, level: notesLevel });
      setNotesRes(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setNotesLoading(false);
    }
  };

  const handleHighlights = async () => {
    if (!activeDocId) return;
    setHlLoading(true);
    setErrorMsg('');
    try {
      const res = await api.studioHighlights(activeDocId);
      setHighlightsRes(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setHlLoading(false);
    }
  };

  const handleStudioChat = async (e) => {
    e.preventDefault();
    const q = chatInput.trim();
    const ids = selectedForChat.length ? selectedForChat : activeDocId ? [activeDocId] : [];
    if (!q || !ids.length) return;
    setChatInput('');
    setChatLoading(true);
    setChatMsgs((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: q, citations: [] }]);
    try {
      const res = await api.studioChat({ doc_ids: ids, query: q, language: sumLang, allow_external_ai: allowExternalAi });
      setChatMsgs((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: res.answer, citations: res.citations || [], provider: res.provider },
      ]);
    } catch (err) {
      setChatMsgs((prev) => [...prev, { id: `e-${Date.now()}`, role: 'assistant', content: `Error: ${err.message}`, citations: [] }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleExamPrep = async () => {
    if (!activeDocId) return;
    setExamLoading(true);
    setMcqAnswers({});
    setFlippedCard({});
    try {
      const res = await api.studioExamPrep({ doc_id: activeDocId, mode: examMode, count: Number(examCount) || 5 });
      setExamRes(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setExamLoading(false);
    }
  };

  const handleCompressActive = async () => {
    if (!activeDocId) return;
    setCompLoading(true);
    setErrorMsg('');
    try {
      const res = await api.studioCompress(activeDocId, compLevel);
      setCompRes(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCompLoading(false);
    }
  };

  const handleCompressDirectFile = async (file) => {
    if (!file) return;
    setCompLoading(true);
    setErrorMsg('');
    try {
      const res = await api.studioCompressUpload(file, compLevel);
      setCompRes(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCompLoading(false);
    }
  };

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, '').replace(/\*/g, ''));
    u.lang = sumLang === 'te' ? 'te-IN' : sumLang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(u);
  };

  const copyText = async (key, text) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const buildExportableText = () => {
    const parts = [];
    if (summaryRes) parts.push(`## Summary (${summaryRes.mode})\n${summaryRes.summary}`);
    if (notesRes) {
      parts.push(`## Study Notes (${notesRes.level})\n${notesRes.short_notes.map((x) => `- ${x}`).join('\n')}`);
      if (notesRes.formulas?.length) parts.push(`## Formulas\n${notesRes.formulas.map((x) => `- ${x}`).join('\n')}`);
      if (notesRes.practice_answers?.length) {
        parts.push(
          `## Practice Answers\n` +
            notesRes.practice_answers.map((pa) => `### ${pa.marks}-Mark: ${pa.question}\n${pa.answer}`).join('\n\n')
        );
      }
    }
    if (examRes?.exam_45_marks?.length) {
      parts.push(
        `## 45-Mark University Exam Paper\n` +
          examRes.exam_45_marks.map((q) => `### ${q.question}\n${q.model_answer}`).join('\n\n')
      );
    }
    if (parts.length === 0 && activeDoc) {
      parts.push(activeDoc.segments.map((s) => `## ${s.ref}: ${s.heading}\n${s.text}`).join('\n\n'));
    }
    return parts.join('\n\n');
  };

  const handleExport = async (fmt) => {
    const content = buildExportableText();
    if (!content) {
      setExportStatus('Upload a document or generate notes/summary first.');
      return;
    }
    setExportStatus(`Preparing ${fmt.toUpperCase()}…`);
    try {
      const fn = await api.studioExport(exportTitle, content, fmt);
      setExportStatus(`Downloaded ${fn}`);
    } catch (err) {
      setExportStatus(`Export failed: ${err.message}`);
    }
  };

  const currentSeg = activeDoc?.segments?.[selectedSegIdx] || null;
  const filteredHighlights = (highlightsRes?.highlights || []).filter((h) => hlFilter === 'all' || h.color === hlFilter);

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-8">
      {/* Studio Banner Header */}
      <div className="editorial-card bg-yellow-soft p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-charcoal text-cream-soft">
              ISOLATED WORKSPACE
            </span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-green-soft border border-charcoal">
              Separate from official KLH_Document.pdf RAG
            </span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal mt-1.5">
            Smart Document Studio
          </h1>
          <p className="text-xs sm:text-sm text-ink/85">
            Upload PDF, DOCX, PPTX, XLSX, CSV, TXT or images → summarize, highlight, annotate, study, quiz, compress & export.
          </p>
        </div>

        <label className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-cream-soft border-[1.5px] border-charcoal cursor-pointer text-xs font-bold shrink-0">
          <input
            type="checkbox"
            checked={allowExternalAi}
            onChange={(e) => setAllowExternalAi(e.target.checked)}
            className="accent-orange w-4 h-4"
          />
          <Shield className="w-3.5 h-3.5 text-lavender" />
          Allow External AI
        </label>
      </div>

      {/* Mobile Pane Switcher */}
      <div className="grid grid-cols-3 gap-1.5 lg:hidden bg-cream-soft p-1 rounded-2xl border-[1.5px] border-charcoal">
        {[
          { id: 'docs', label: `Files (${docs.length})` },
          { id: 'viewer', label: 'Document' },
          { id: 'studio', label: 'AI Tools' },
        ].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setMobilePane(p.id)}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              mobilePane === p.id ? 'bg-orange text-cream-soft' : 'text-ink'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-blush-soft border-[1.5px] border-charcoal text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="underline">Dismiss</button>
        </div>
      )}

      {/* 3-Panel Desktop Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Upload Dropzone & Uploaded Docs */}
        <section className={`lg:col-span-3 space-y-3 ${mobilePane === 'docs' ? 'block' : 'hidden lg:block'}`}>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`editorial-card p-4 text-center space-y-2.5 transition-colors ${
              dragOver ? 'bg-green-soft' : 'bg-cream-soft'
            }`}
          >
            <Upload className="w-7 h-7 text-orange mx-auto" />
            <div className="text-xs font-bold text-charcoal">
              {uploading ? 'Parsing files…' : 'Drop files or click to upload'}
            </div>
            <p className="text-[10.5px] text-muted leading-snug">
              PDF, DOCX, PPTX, TXT, CSV, XLSX, PNG, JPG (max 25 MB each)
            </p>
            <label className="inline-block editorial-pill px-4 py-1.5 bg-orange text-cream-soft text-xs font-bold cursor-pointer">
              Select Files
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.xls,.xlsx,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>
          </div>

          {uploadReport.length > 0 && (
            <div className="space-y-1.5">
              {uploadReport.map((r, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl border border-charcoal text-[11px] ${
                    r.status === 'ready' ? 'bg-green-soft' : 'bg-blush-soft'
                  }`}
                >
                  <div className="font-bold truncate flex items-center gap-1">
                    {r.status === 'ready' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                    {r.filename}
                  </div>
                  {r.error && <div className="text-charcoal mt-0.5 leading-snug">{r.error}</div>}
                  {r.warnings?.length > 0 && <div className="text-orange font-semibold mt-0.5">{r.warnings[0]}</div>}
                </div>
              ))}
            </div>
          )}

          <div className="editorial-card bg-cream-soft p-3 space-y-2 max-h-[540px] overflow-y-auto">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Documents ({docs.length})
              </span>
              {docs.length > 0 && (
                <button onClick={handleClearAll} className="text-[10px] font-bold text-orange hover:underline">
                  Clear All
                </button>
              )}
            </div>

            {docs.length === 0 ? (
              <p className="text-xs text-muted p-3 text-center">No uploaded files yet.</p>
            ) : (
              docs.map((d) => {
                const active = activeDocId === d.id;
                const checked = selectedForChat.includes(d.id);
                return (
                  <div
                    key={d.id}
                    className={`p-2.5 rounded-2xl border-[1.5px] transition-colors space-y-1.5 ${
                      active ? 'bg-orange-soft border-charcoal shadow-pill' : 'bg-white border-charcoal/20 hover:border-charcoal'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDocId(d.id);
                          setMobilePane('viewer');
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-bold text-charcoal truncate">{d.filename}</div>
                        <div className="text-[10px] font-mono text-muted mt-0.5">
                          {d.file_type} · {fmtBytes(d.size_bytes)} · {d.page_count}p
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(d.id)}
                        className="p-1 rounded-lg hover:bg-blush-soft"
                        title="Delete document"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-charcoal" />
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5 text-[10px] font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedForChat((prev) =>
                            prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                          )
                        }
                        className="accent-lavender"
                      />
                      Include in AI Chat / Compare
                    </label>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* CENTER PANEL: Original Document Viewer */}
        <section className={`lg:col-span-4 editorial-card bg-white p-4 space-y-3 min-h-[540px] flex flex-col ${mobilePane === 'viewer' ? 'flex' : 'hidden lg:flex'}`}>
          {!activeDoc ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted space-y-2">
              <FileText className="w-10 h-10 text-lavender" />
              <div className="text-sm font-bold text-charcoal">Select or upload a document</div>
              <p className="text-xs max-w-xs">View original extracted pages, slides, spreadsheet rows, or raw PDF embeds right here.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-charcoal/15">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-charcoal truncate">{activeDoc.filename}</div>
                  <div className="text-[10px] font-mono text-muted">
                    {activeDoc.file_type} · {activeDoc.page_count} page/slide(s) · {activeDoc.word_count} words
                  </div>
                </div>
                {activeDoc.file_type === 'PDF' && (
                  <div className="inline-flex rounded-full border border-charcoal bg-cream p-0.5">
                    <button onClick={() => setViewerMode('text')} className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${viewerMode === 'text' ? 'bg-charcoal text-cream-soft' : ''}`}>Text</button>
                    <button onClick={() => setViewerMode('pdf')} className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${viewerMode === 'pdf' ? 'bg-charcoal text-cream-soft' : ''}`}>PDF</button>
                  </div>
                )}
              </div>

              {viewerMode === 'pdf' && activeDoc.file_type === 'PDF' ? (
                <iframe src={api.studioRawUrl(activeDoc.id, false)} title={activeDoc.filename} className="w-full flex-1 min-h-[460px] rounded-xl border border-charcoal/20" />
              ) : (
                <>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {activeDoc.segments.map((seg, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedSegIdx(i)}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-charcoal ${
                          selectedSegIdx === i ? 'bg-charcoal text-cream-soft' : 'bg-cream hover:bg-yellow-soft'
                        }`}
                      >
                        {seg.ref}
                      </button>
                    ))}
                  </div>
                  {currentSeg && (
                    <div className="flex-1 overflow-y-auto max-h-[460px] p-3.5 rounded-2xl bg-cream-soft border border-charcoal/15 space-y-2">
                      <div className="text-xs font-bold text-orange">{currentSeg.ref} — {currentSeg.heading}</div>
                      <p className="text-[12.5px] leading-relaxed text-ink whitespace-pre-line">{currentSeg.text}</p>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>

        {/* RIGHT PANEL: 8 Functional Studio Tabs */}
        <section className={`lg:col-span-5 editorial-card bg-cream-soft p-4 space-y-4 min-h-[540px] ${mobilePane === 'studio' ? 'block' : 'hidden lg:block'}`}>
          {/* Tabs */}
          <div className="flex flex-wrap gap-1.5 pb-3 border-b border-charcoal/15">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold border-[1.5px] transition-colors ${
                    active ? 'bg-charcoal text-cream-soft border-charcoal' : 'bg-white text-charcoal border-charcoal/25 hover:bg-yellow-soft'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-3 text-xs">
              {activeDoc ? (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-3 rounded-2xl bg-white border border-charcoal">
                      <div className="font-display font-extrabold text-xl">{activeDoc.page_count}</div>
                      <div className="text-[10px] text-muted font-bold">Pages/Slides</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white border border-charcoal">
                      <div className="font-display font-extrabold text-xl">{activeDoc.word_count}</div>
                      <div className="text-[10px] text-muted font-bold">Words</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white border border-charcoal">
                      <div className="font-display font-extrabold text-xl">{activeDoc.file_type}</div>
                      <div className="text-[10px] text-muted font-bold">{fmtBytes(activeDoc.size_bytes)}</div>
                    </div>
                  </div>
                  {activeDoc.warnings?.length > 0 && (
                    <div className="p-3 rounded-2xl bg-yellow-soft border border-charcoal space-y-1">
                      {activeDoc.warnings.map((w, i) => (
                        <div key={i} className="font-semibold flex gap-1.5 items-start"><AlertTriangle className="w-4 h-4 text-orange shrink-0" /> {w}</div>
                      ))}
                    </div>
                  )}
                  <div className="p-3.5 rounded-2xl bg-green-soft border border-charcoal space-y-1">
                    <div className="font-bold text-charcoal">Ready for AI Study Workflows</div>
                    <p className="text-ink leading-relaxed">Use the tabs above to summarize, chat across documents, highlight & export annotated PDFs, generate 2/5/10/15-mark notes, practice a 45-mark exam, or compress PDFs.</p>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center text-muted space-y-2">
                  <Sparkles className="w-8 h-8 text-orange mx-auto" />
                  <div className="text-sm font-bold text-charcoal">Welcome to Smart Document Studio</div>
                  <p>Upload any PDF, Word, PowerPoint, Excel, CSV, TXT, or image file to get started.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SUMMARIZE */}
          {tab === 'summarize' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select value={sumMode} onChange={(e) => setSumMode(e.target.value)} className="px-3 py-2 rounded-xl editorial-input text-xs font-bold">
                  <option value="short">Short Summary</option>
                  <option value="medium">Medium Summary</option>
                  <option value="detailed">Detailed Summary</option>
                  <option value="custom">Custom Word Limit</option>
                  <option value="bullet">Bullet-Point Summary</option>
                  <option value="chapter">Chapter-wise Summary</option>
                  <option value="page">Page-wise Summary</option>
                  <option value="simple">Simple English Summary</option>
                  <option value="exam">Exam-Oriented Summary</option>
                </select>
                <select value={sumLang} onChange={(e) => setSumLang(e.target.value)} className="px-3 py-2 rounded-xl editorial-input text-xs font-bold">
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
              {sumMode === 'custom' && (
                <input type="number" min="30" max="1200" value={customWords} onChange={(e) => setCustomWords(e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs font-mono" placeholder="Target word count (30–1200)" />
              )}
              <button onClick={handleSummarize} disabled={!activeDocId || sumLoading} className="w-full editorial-pill py-2.5 bg-orange text-cream-soft text-xs font-bold disabled:opacity-40">
                {sumLoading ? 'Summarizing…' : 'Generate Summary'}
              </button>

              {summaryRes && (
                <div className="space-y-3 max-h-[370px] overflow-y-auto pr-1">
                  <div className="flex flex-wrap gap-1.5 text-[10.5px] font-mono">
                    <span className="px-2 py-0.5 rounded-full bg-white border border-charcoal">Original: {summaryRes.original_words}w</span>
                    <span className="px-2 py-0.5 rounded-full bg-green-soft border border-charcoal font-bold">Summary: {summaryRes.summary_words}w</span>
                    <span className="px-2 py-0.5 rounded-full bg-lavender-soft border border-charcoal">{summaryRes.provider}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-charcoal text-xs leading-relaxed whitespace-pre-line">
                    {summaryRes.summary.replace(/\*\*/g, '')}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => copyText('sum', summaryRes.summary)} className="editorial-pill px-3 py-1 bg-yellow-soft text-[11px] font-bold inline-flex items-center gap-1">
                      {copiedKey === 'sum' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
                    </button>
                    <button onClick={() => speak(summaryRes.summary)} className="editorial-pill px-3 py-1 bg-lavender-soft text-[11px] font-bold inline-flex items-center gap-1">
                      <Volume2 className="w-3 h-3" /> Read Aloud
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AI CHAT (Isolated Multi-Doc RAG) */}
          {tab === 'chat' && (
            <div className="flex flex-col h-[430px] space-y-2.5">
              <div className="text-[11px] text-muted flex items-center justify-between">
                <span>Chatting with <strong>{selectedForChat.length || (activeDocId ? 1 : 0)}</strong> selected file(s)</span>
                <button onClick={async () => { await api.studioClearChat(); setChatMsgs([]); }} className="text-orange font-bold hover:underline">Clear</button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {chatMsgs.length === 0 && (
                  <div className="p-4 rounded-2xl bg-white border border-charcoal/20 text-xs text-muted text-center">
                    Ask questions, compare multiple selected documents, or request explanations strictly from your uploaded files.
                  </div>
                )}
                {chatMsgs.map((m, i) => (
                  <div key={m.id || i} className={`p-3 rounded-2xl text-xs space-y-1.5 border ${m.role === 'user' ? 'bg-charcoal text-cream-soft ml-6 border-charcoal' : 'bg-white text-ink mr-4 border-charcoal/30'}`}>
                    <div className="whitespace-pre-line leading-relaxed">{m.content.replace(/\*\*/g, '')}</div>
                    {m.citations?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {m.citations.slice(0, 4).map((c, ci) => (
                          <button
                            key={ci}
                            type="button"
                            onClick={() => {
                              setActiveDocId(c.doc_id);
                              setMobilePane('viewer');
                            }}
                            className="px-2 py-0.5 rounded-full bg-lavender-soft border border-charcoal text-[10px] font-bold text-charcoal"
                          >
                            {c.filename.slice(0, 14)} · {c.ref}
                          </button>
                        ))}
                      </div>
                    )}
                    {m.role === 'assistant' && (
                      <button onClick={() => speak(m.content)} className="inline-flex items-center gap-1 text-[10px] font-bold text-lavender hover:underline">
                        <Volume2 className="w-3 h-3" /> Read aloud
                      </button>
                    )}
                  </div>
                ))}
                {chatLoading && <div className="text-xs font-bold text-orange">Searching uploaded documents…</div>}
              </div>
              <form onSubmit={handleStudioChat} className="flex gap-1.5">
                <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask about your uploaded doc(s)…" className="flex-1 px-3 py-2 rounded-full editorial-input text-xs min-w-0" />
                <button type="submit" disabled={!chatInput.trim() || chatLoading || (!activeDocId && !selectedForChat.length)} className="px-4 py-2 rounded-full bg-orange text-cream-soft text-xs font-bold border border-charcoal disabled:opacity-40 inline-flex items-center gap-1">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: HIGHLIGHTS */}
          {tab === 'highlights' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button onClick={handleHighlights} disabled={!activeDocId || hlLoading} className="flex-1 editorial-pill py-2 bg-orange text-cream-soft text-xs font-bold disabled:opacity-40">
                  {hlLoading ? 'Analyzing…' : 'Highlight Key Topics'}
                </button>
                {activeDoc?.file_type === 'PDF' && (
                  <button
                    onClick={() => api.studioDownloadAnnotatedPdf(activeDoc.id, activeDoc.filename).catch((e) => setErrorMsg(e.message))}
                    className="editorial-pill px-3 py-2 bg-green-soft text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Annotated PDF
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => setHlFilter('all')} className={`px-2 py-0.5 rounded-full text-[10px] font-bold border border-charcoal ${hlFilter === 'all' ? 'bg-charcoal text-cream-soft' : 'bg-white'}`}>All</button>
                {Object.entries(HL_STYLES).map(([k, v]) => (
                  <button key={k} onClick={() => setHlFilter(k)} className={`px-2 py-0.5 rounded-full text-[10px] font-bold border border-charcoal inline-flex items-center gap-1 ${hlFilter === k ? v.bg : 'bg-white'}`}>
                    <span className={`w-2 h-2 rounded-full ${v.dot} border border-charcoal`} /> {v.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {filteredHighlights.map((hl) => {
                  const st = HL_STYLES[hl.color] || HL_STYLES.yellow;
                  return (
                    <button
                      key={hl.id}
                      type="button"
                      onClick={() => {
                        const idx = Math.max(0, (hl.page_index || 1) - 1);
                        setSelectedSegIdx(Math.min(idx, (activeDoc?.segments?.length || 1) - 1));
                        setViewerMode('text');
                        setMobilePane('viewer');
                      }}
                      className={`w-full text-left p-3 rounded-2xl border border-charcoal ${st.bg} space-y-1`}
                    >
                      <div className="flex justify-between text-[10px] font-bold">
                        <span>{hl.category}</span>
                        <span className="font-mono">{hl.ref}</span>
                      </div>
                      <p className="text-xs text-charcoal leading-snug">{hl.text}</p>
                      <p className="text-[10.5px] text-ink/80 italic">Why important: {hl.reason}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: STUDY NOTES */}
          {tab === 'notes' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <select value={notesLevel} onChange={(e) => setNotesLevel(e.target.value)} className="px-3 py-2 rounded-xl editorial-input text-xs font-bold">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <button onClick={handleNotes} disabled={!activeDocId || notesLoading} className="flex-1 editorial-pill py-2 bg-orange text-cream-soft text-xs font-bold disabled:opacity-40">
                  {notesLoading ? 'Generating…' : 'Generate Study Notes'}
                </button>
              </div>
              {notesRes && (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 text-xs">
                  <div className="p-3 rounded-2xl bg-yellow-soft border border-charcoal">
                    <div className="font-bold mb-1">Key Concepts</div>
                    <div className="flex flex-wrap gap-1">{notesRes.key_terms.map((t) => <span key={t} className="px-2 py-0.5 rounded-full bg-white border border-charcoal text-[10px] font-bold">{t}</span>)}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white border border-charcoal space-y-1">
                    <div className="font-bold">Short Notes & Revision Sheet</div>
                    {notesRes.short_notes.map((n, i) => <div key={i}>• {n}</div>)}
                  </div>
                  {notesRes.formulas?.length > 0 && (
                    <div className="p-3 rounded-2xl bg-sky-soft border border-charcoal space-y-1 font-mono text-[11px]">
                      <div className="font-sans font-bold">Formula Sheet</div>
                      {notesRes.formulas.map((f, i) => <div key={i}>{f}</div>)}
                    </div>
                  )}
                  <div className="p-3 rounded-2xl bg-lavender-soft border border-charcoal space-y-2">
                    <div className="font-bold">2 / 5 / 10 / 15-Mark Practice Answers</div>
                    {notesRes.practice_answers.map((pa) => (
                      <div key={pa.marks} className="p-2.5 rounded-xl bg-white border border-charcoal/25">
                        <div className="font-bold text-orange">{pa.marks}-Mark: {pa.question}</div>
                        <p className="mt-1 whitespace-pre-line text-[11px]">{pa.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: QUIZ & 45-MARK EXAM PREP */}
          {tab === 'quiz' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <select value={examMode} onChange={(e) => setExamMode(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl editorial-input text-xs font-bold">
                  <option value="mixed">Mixed Pack (MCQ + Flashcards + Q&A)</option>
                  <option value="exam45">45-Mark Exam (3 × 15 Marks)</option>
                  <option value="mcq">Interactive MCQs</option>
                  <option value="flashcards">Flashcards</option>
                  <option value="short">Short Answers (2/5m)</option>
                  <option value="scenario">Scenario-Based</option>
                </select>
                <input type="number" min="1" max="15" value={examCount} onChange={(e) => setExamCount(e.target.value)} className="px-2.5 py-2 rounded-xl editorial-input text-xs font-mono" />
              </div>
              <button onClick={handleExamPrep} disabled={!activeDocId || examLoading} className="w-full editorial-pill py-2 bg-orange text-cream-soft text-xs font-bold disabled:opacity-40">
                {examLoading ? 'Building Exam Pack…' : 'Generate Practice Material'}
              </button>

              {examRes && (
                <div className="space-y-3 max-h-[370px] overflow-y-auto pr-1 text-xs">
                  {examRes.exam_45_marks?.length > 0 && (
                    <div className="p-3 rounded-2xl bg-blush-soft border border-charcoal space-y-2">
                      <div className="font-bold">45-Mark University Exam Mode (3 × 15m)</div>
                      {examRes.exam_45_marks.map((q) => (
                        <div key={q.id} className="p-2.5 rounded-xl bg-white border border-charcoal/25 space-y-1">
                          <div className="font-bold text-charcoal">{q.question}</div>
                          <details className="text-[11px] text-ink">
                            <summary className="cursor-pointer font-bold text-orange">Show Model Answer</summary>
                            <p className="mt-1 whitespace-pre-line">{q.model_answer}</p>
                          </details>
                        </div>
                      ))}
                    </div>
                  )}

                  {examRes.mcqs?.map((q) => {
                    const picked = mcqAnswers[q.id];
                    return (
                      <div key={q.id} className="p-3 rounded-2xl bg-white border border-charcoal space-y-2">
                        <div className="font-bold">{q.question}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {q.options.map((opt) => {
                            const isPicked = picked === opt;
                            const isRight = opt === q.correct;
                            let cls = 'bg-cream border-charcoal/30';
                            if (picked) {
                              if (isRight) cls = 'bg-green-soft border-charcoal font-bold';
                              else if (isPicked) cls = 'bg-blush-soft border-charcoal';
                            }
                            return (
                              <button key={opt} onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: opt }))} className={`p-2 rounded-xl border text-left text-[11px] ${cls}`}>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {examRes.flashcards?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {examRes.flashcards.map((fc) => {
                        const flipped = flippedCard[fc.id];
                        return (
                          <button
                            key={fc.id}
                            onClick={() => setFlippedCard((prev) => ({ ...prev, [fc.id]: !prev[fc.id] }))}
                            className={`p-3 rounded-2xl border border-charcoal text-left min-h-[82px] ${flipped ? 'bg-green-soft' : 'bg-yellow-soft'}`}
                          >
                            <div className="text-[10px] font-bold flex items-center justify-between mb-1">
                              <span>{flipped ? 'ANSWER' : 'FLASHCARD'}</span>
                              <RotateCw className="w-3 h-3" />
                            </div>
                            <div className="text-[11px] leading-snug">{flipped ? fc.back : fc.front}</div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: REAL PDF COMPRESSOR */}
          {tab === 'compress' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'light', label: 'Light', sub: 'Best quality' },
                  { id: 'standard', label: 'Standard', sub: 'Balanced' },
                  { id: 'strong', label: 'Strong', sub: 'Smallest size' },
                ].map((lv) => (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => setCompLevel(lv.id)}
                    className={`p-2.5 rounded-2xl border-[1.5px] border-charcoal text-center ${
                      compLevel === lv.id ? 'bg-orange text-cream-soft' : 'bg-white text-charcoal'
                    }`}
                  >
                    <div className="font-bold">{lv.label}</div>
                    <div className="text-[10px] opacity-85">{lv.sub}</div>
                  </button>
                ))}
              </div>

              {compLevel === 'strong' && (
                <div className="p-2.5 rounded-xl bg-yellow-soft border border-charcoal font-semibold flex gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-orange shrink-0" />
                  Strong compression may reduce image/scan readability.
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleCompressActive}
                  disabled={!activeDoc || activeDoc.file_type !== 'PDF' || compLoading}
                  className="flex-1 editorial-pill py-2.5 bg-charcoal text-cream-soft font-bold disabled:opacity-40"
                >
                  {compLoading ? 'Compressing…' : 'Compress Selected PDF'}
                </button>
                <label className="editorial-pill px-3.5 py-2.5 bg-lavender text-cream-soft font-bold cursor-pointer">
                  Any PDF
                  <input type="file" accept="application/pdf" className="hidden" onChange={(e) => handleCompressDirectFile(e.target.files?.[0])} />
                </label>
              </div>

              {compRes && (
                <div className={`p-4 rounded-2xl border-[1.5px] border-charcoal space-y-3 ${compRes.effective ? 'bg-green-soft' : 'bg-yellow-soft'}`}>
                  <div className="font-bold text-sm text-charcoal">
                    {compRes.effective ? `Reduced by ${compRes.reduction_pct}%` : 'Compression Ineffective (Output Not Smaller)'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="p-2 rounded-xl bg-white border border-charcoal/20">Original: <strong>{fmtBytes(compRes.original_bytes)}</strong></div>
                    <div className="p-2 rounded-xl bg-white border border-charcoal/20">Output: <strong>{fmtBytes(compRes.compressed_bytes)}</strong></div>
                    <div className="p-2 rounded-xl bg-white border border-charcoal/20">Pages: {compRes.pages_before} → {compRes.pages_after}</div>
                    <div className="p-2 rounded-xl bg-white border border-charcoal/20">Images opt: {compRes.images_recompressed}</div>
                  </div>
                  {compRes.warning && <p className="text-[11px] font-semibold text-charcoal">{compRes.warning}</p>}
                  <div className="flex gap-2">
                    <a href={api.studioCompressedUrl(compRes.id, false)} target="_blank" rel="noreferrer" className="editorial-pill px-3 py-1.5 bg-white font-bold inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> Preview
                    </a>
                    <a href={api.studioCompressedUrl(compRes.id, true)} className="editorial-pill px-3 py-1.5 bg-charcoal text-cream-soft font-bold inline-flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 8: EXPORT & DOWNLOAD CENTER */}
          {tab === 'download' && (
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-charcoal">Export Title</span>
                <input value={exportTitle} onChange={(e) => setExportTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'pdf', label: 'Export PDF', bg: 'bg-orange text-cream-soft' },
                  { id: 'docx', label: 'Export Word (.docx)', bg: 'bg-sky-soft text-charcoal' },
                  { id: 'md', label: 'Export Markdown', bg: 'bg-lavender-soft text-charcoal' },
                  { id: 'txt', label: 'Export Plain Text', bg: 'bg-yellow-soft text-charcoal' },
                ].map((f) => (
                  <button key={f.id} onClick={() => handleExport(f.id)} className={`editorial-pill py-3 font-bold inline-flex items-center justify-center gap-1.5 ${f.bg}`}>
                    <Download className="w-3.5 h-3.5" /> {f.label}
                  </button>
                ))}
              </div>
              {exportStatus && <div className="p-2.5 rounded-xl bg-green-soft border border-charcoal font-bold">{exportStatus}</div>}
              <p className="text-[11px] text-muted">Exports include whichever summary, study notes, and 45-mark exam content you've generated — or the extracted document text.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
