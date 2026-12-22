import React, { useEffect, useState } from 'react';
import {
  Settings,
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  Bookmark,
  Trash2,
  BookOpen,
  Shield,
  KeyRound,
} from 'lucide-react';
import { api } from '../api/client';

function StatusBadge({ status }) {
  const map = {
    Working: { bg: 'bg-green-soft', icon: CheckCircle2 },
    Failed: { bg: 'bg-blush-soft', icon: XCircle },
    'Not Configured': { bg: 'bg-yellow-soft', icon: AlertTriangle },
    Unsupported: { bg: 'bg-cream-deep', icon: AlertTriangle },
    Untested: { bg: 'bg-cream', icon: Activity },
  };
  const cfg = map[status] || map.Untested;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-charcoal text-[11px] font-bold ${cfg.bg}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {status}
    </span>
  );
}

export default function SettingsDiagnostics({ onOpenPdf }) {
  const [diag, setDiag] = useState(null);
  const [browserChecks, setBrowserChecks] = useState(null);
  const [running, setRunning] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [testingAi, setTestingAi] = useState(false);
  const [bookmarks, setBookmarks] = useState([]);

  const loadBookmarks = () => {
    api.listBookmarks().then(setBookmarks).catch(() => {});
  };

  useEffect(() => {
    loadBookmarks();
  }, []);

  const runDiagnostics = async () => {
    setRunning(true);
    try {
      // Backend live tests
      const be = await api.diagnostics();
      setDiag(be);

      // Browser live checks
      const hasRec = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
      const hasTts = 'speechSynthesis' in window;
      let voices = hasTts ? window.speechSynthesis.getVoices() || [] : [];
      if (hasTts && voices.length === 0) {
        await new Promise((r) => setTimeout(r, 350));
        voices = window.speechSynthesis.getVoices() || [];
      }
      let micStatus = 'Unsupported';
      let micDetail = 'navigator.mediaDevices.getUserMedia unavailable.';
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop());
          const devs = await navigator.mediaDevices.enumerateDevices();
          const mics = devs.filter((d) => d.kind === 'audioinput');
          micStatus = 'Working';
          micDetail = `${mics.length} audio input device(s) detected and permission granted.`;
        } catch (err) {
          micStatus = err.name === 'NotAllowedError' ? 'Failed' : 'Unsupported';
          micDetail = `${err.name}: ${err.message}`;
        }
      }

      setBrowserChecks({
        frontend: { status: 'Working', detail: `React + Vite active on ${window.location.origin}.` },
        microphone: { status: micStatus, detail: micDetail },
        speech_recognition: {
          status: hasRec ? 'Working' : 'Unsupported',
          detail: hasRec ? 'Web Speech Recognition API available.' : 'Not supported in this browser — text fallback active.',
        },
        speech_synthesis: {
          status: !hasTts ? 'Unsupported' : voices.length > 0 ? 'Working' : 'Not Configured',
          detail: !hasTts
            ? 'SpeechSynthesis API unavailable.'
            : voices.length > 0
            ? `${voices.length} OS/browser voice(s) loaded.`
            : 'API supported, but 0 OS/browser voice packs are currently exposed by this browser.',
        },
      });
    } catch (err) {
      setDiag({ backend: { status: 'Failed', detail: err.message } });
    } finally {
      setRunning(false);
    }
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    try {
      const res = await api.testAi();
      setAiResult(res);
    } catch (err) {
      setAiResult({ status: 'Failed', provider: 'Backend', detail: err.message });
    } finally {
      setTestingAi(false);
    }
  };

  const rows = [
    ['Frontend', browserChecks?.frontend],
    ['Backend API', diag?.backend],
    ['AI API Provider', diag?.ai_api],
    ['RAG Index (KLH_Document.pdf)', diag?.rag_index],
    ['SQLite Database', diag?.database],
    ['PDF Extraction (PyMuPDF)', diag?.pdf_extraction],
    ['Document Upload (DOCX/PPTX/XLSX)', diag?.document_upload],
    ['PDF Compression (PyMuPDF)', diag?.pdf_compression],
    ['OCR (Tesseract Binary)', diag?.ocr],
    ['Microphone Access', browserChecks?.microphone],
    ['Speech Recognition (STT)', browserChecks?.speech_recognition],
    ['Speech Synthesis (TTS)', browserChecks?.speech_synthesis],
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="editorial-card bg-lavender-soft p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal flex items-center gap-2">
            <Settings className="w-7 h-7 text-charcoal" />
            Settings & System Diagnostics
          </h1>
          <p className="text-sm text-ink/85 mt-1">
            Run real live checks against every backend, database, PDF, AI API, and browser audio component.
          </p>
        </div>
        <button
          type="button"
          onClick={runDiagnostics}
          disabled={running}
          className="editorial-pill px-5 py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          {running ? 'Running Diagnostics…' : 'Run Diagnostics'}
        </button>
      </div>

      {/* Live Diagnostics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {rows.map(([label, item]) => (
          <div key={label} className="editorial-card bg-cream-soft p-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-charcoal">{label}</div>
              <p className="text-xs text-muted mt-1 leading-relaxed break-words">
                {item ? item.detail : 'Click "Run Diagnostics" to verify live.'}
              </p>
            </div>
            <div className="shrink-0">
              <StatusBadge status={item?.status || 'Untested'} />
            </div>
          </div>
        ))}
      </div>

      {/* AI Provider Connection Test */}
      <div className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-charcoal flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-orange" />
              AI API Connection Test (Backend Secrets Only)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              API keys are never stored or exposed in the browser. Configure <code className="font-mono text-charcoal">backend/.env</code> using <code className="font-mono text-charcoal">backend/.env.example</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTestAi}
            disabled={testingAi}
            className="editorial-pill px-4 py-2 bg-yellow-soft text-xs font-bold text-charcoal whitespace-nowrap"
          >
            {testingAi ? 'Testing…' : 'Test AI Connection'}
          </button>
        </div>

        {aiResult && (
          <div className="p-4 rounded-2xl bg-white border-[1.5px] border-charcoal flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-charcoal">{aiResult.provider}</div>
              <div className="text-xs text-muted mt-0.5">{aiResult.detail}</div>
            </div>
            <StatusBadge status={aiResult.status} />
          </div>
        )}

        <div className="p-3.5 rounded-2xl bg-green-soft/60 border border-charcoal/30 flex items-start gap-2.5 text-xs text-ink">
          <Shield className="w-4 h-4 text-green shrink-0 mt-0.5" />
          <span>
            <strong>Privacy Guarantee:</strong> Uploaded documents in Smart Document Studio stay strictly in local SQLite/disk storage and are <strong>never</strong> sent to external AI providers unless you explicitly tick <em>"Allow External AI"</em> on a request.
          </span>
        </div>
      </div>

      {/* Bookmarks */}
      <div className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-charcoal flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-lavender" />
            Saved Bookmarks ({bookmarks.length})
          </h2>
        </div>

        {bookmarks.length === 0 ? (
          <p className="text-xs text-muted py-4">
            No bookmarks yet. Bookmark any citation or regulation page directly from the Evidence PDF panel!
          </p>
        ) : (
          <div className="space-y-2">
            {bookmarks.map((bm) => (
              <div key={bm.id} className="p-3.5 rounded-2xl bg-white border border-charcoal/25 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-charcoal truncate">{bm.title}</div>
                  <div className="text-xs text-muted truncate">{bm.subtitle}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {bm.page_number && (
                    <button
                      type="button"
                      onClick={() => onOpenPdf(bm.page_number)}
                      className="editorial-pill px-3 py-1 bg-yellow-soft text-xs font-bold inline-flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> p.{bm.page_number}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteBookmark(bm.id);
                      loadBookmarks();
                    }}
                    className="p-1.5 rounded-full border border-charcoal/30 hover:bg-blush-soft"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
