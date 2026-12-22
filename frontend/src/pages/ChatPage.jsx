import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Mic,
  MicOff,
  Copy,
  Check,
  RotateCcw,
  Plus,
  BookOpen,
  AlertCircle,
  Sparkles,
  PanelRightOpen,
  Volume2,
} from 'lucide-react';
import { SUGGESTED_QUESTIONS } from '../data/modules';
import { KanoraMark } from '../components/Illustrations';

function renderInlineFormatting(text) {
  // Bold (**text**) and italic (*text*) safely without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-charcoal">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="italic text-muted font-medium">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedAnswer({ text }) {
  const lines = (text || '').split('\n').filter((l) => l.trim().length > 0);
  return (
    <div className="space-y-2 text-[14.5px] leading-relaxed text-ink">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={i} className="flex gap-2.5 items-start">
              <span className="w-2 h-2 rounded-full bg-orange border border-charcoal mt-2 shrink-0" />
              <div className="flex-1 min-w-0">{renderInlineFormatting(trimmed.slice(2))}</div>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}

const LANG_OPTIONS = [
  { code: 'en', label: 'English', speech: 'en-IN' },
  { code: 'te', label: 'తెలుగు', speech: 'te-IN' },
  { code: 'hi', label: 'हिन्दी', speech: 'hi-IN' },
];

export default function ChatPage({
  messages,
  loading,
  language,
  onLanguageChange,
  onSendMessage,
  onRegenerate,
  onNewChat,
  onSelectCitation,
  onToggleEvidence,
  evidenceOpen,
}) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    onSendMessage(q);
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const handleSpeak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/#+\s/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    const opt = LANG_OPTIONS.find((l) => l.code === language) || LANG_OPTIONS[0];
    utter.lang = opt.speech;
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('Voice input is not supported in this browser. Please type your question below.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    setMicNote('');
    const rec = new SpeechRec();
    const opt = LANG_OPTIONS.find((l) => l.code === language) || LANG_OPTIONS[0];
    rec.lang = opt.speech;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript);
    };
    rec.onerror = () => {
      setListening(false);
      setMicNote('Microphone unavailable or permission denied. You can continue typing.');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] max-w-4xl mx-auto">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-[1.5px] border-charcoal/15 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <KanoraMark className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-charcoal leading-none truncate">
              Ask KANORA
            </h1>
            <p className="text-xs text-muted mt-0.5 truncate">
              Grounded RAG answers with clickable PDF citations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-full border-[1.5px] border-charcoal bg-cream-soft p-0.5">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onLanguageChange(opt.code)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  language === opt.code ? 'bg-lavender text-cream-soft' : 'text-ink hover:bg-cream-deep'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onNewChat}
            className="editorial-pill inline-flex items-center gap-1.5 px-3 py-1.5 bg-cream-soft text-xs font-bold text-charcoal hover:bg-yellow-soft"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </button>

          {!evidenceOpen && (
            <button
              type="button"
              onClick={onToggleEvidence}
              className="editorial-pill inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-soft text-xs font-bold text-charcoal"
            >
              <PanelRightOpen className="w-3.5 h-3.5" />
              Evidence
            </button>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1">
        {messages.length === 0 ? (
          <div className="py-6 space-y-6">
            <div className="editorial-card bg-cream-soft p-6 sm:p-8 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow border border-charcoal text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5" /> Strictly grounded in KLH_Document.pdf
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal">
                What regulation can I clarify today?
              </h2>
              <p className="text-sm text-muted mt-2 max-w-lg mx-auto">
                Type a plain-English question or tap the microphone. Every answer includes clickable citations that open the exact supporting PDF page.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted px-1">
                Official 10 Test Queries & Suggestions
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUGGESTED_QUESTIONS.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSendMessage(q)}
                    className="text-left p-3.5 rounded-2xl bg-cream-soft border-[1.5px] border-charcoal hover:bg-yellow-soft transition-all shadow-[0_2px_0_0_#202020] text-xs sm:text-[13px] font-medium text-ink leading-snug"
                  >
                    <span className="inline-block font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange text-cream-soft mr-2">
                      Q{idx + 1}
                    </span>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {isUser ? (
                    <div className="max-w-[85%] sm:max-w-[75%] px-5 py-3.5 rounded-3xl rounded-tr-lg bg-charcoal text-cream-soft border-[1.5px] border-charcoal shadow-pill text-[14.5px] font-medium leading-relaxed">
                      {msg.text}
                    </div>
                  ) : (
                    <div className="w-full max-w-[96%] sm:max-w-[92%] editorial-card bg-cream-soft p-5 space-y-4">
                      {/* Header meta */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-charcoal/10">
                        <div className="flex items-center gap-2">
                          <KanoraMark className="w-6 h-6" />
                          <span className="font-display font-bold text-sm text-charcoal">KANORA</span>
                          {msg.is_in_scope === false ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blush-soft border border-charcoal text-charcoal">
                              <AlertCircle className="w-3 h-3" /> Not in PDF
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-soft border border-charcoal text-charcoal">
                              Grounded · {Math.round((msg.confidence || 0.75) * 100)}%
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-muted">
                          {msg.provider || 'Hybrid RAG'}
                        </span>
                      </div>

                      {/* Answer body */}
                      <FormattedAnswer text={msg.text} />

                      {/* Clickable Citations */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="space-y-2 pt-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-lavender" />
                            Sources — click any citation to inspect the PDF page
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {msg.citations.map((c, ci) => (
                              <button
                                key={`${c.chunk_id}-${ci}`}
                                type="button"
                                onClick={() => onSelectCitation(c, msg.citations)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lavender-soft hover:bg-yellow-soft border-[1.5px] border-charcoal text-[11.5px] font-bold text-charcoal transition-colors"
                              >
                                <span className="font-mono text-orange">p.{c.page_number}</span>
                                <span className="max-w-[200px] truncate">{c.section}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Follow-up suggestions */}
                      {msg.follow_ups && msg.follow_ups.length > 0 && idx === messages.length - 1 && (
                        <div className="pt-2 flex flex-wrap gap-1.5">
                          {msg.follow_ups.map((fq, fi) => (
                            <button
                              key={fi}
                              type="button"
                              onClick={() => onSendMessage(fq)}
                              className="text-[11.5px] font-semibold px-3 py-1 rounded-full bg-cream border border-charcoal/40 hover:border-charcoal hover:bg-yellow-soft transition-colors text-ink"
                            >
                              + {fq}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t border-charcoal/10">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border border-charcoal/25 hover:border-charcoal hover:bg-cream transition-colors"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-green" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedId === msg.id ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpeak(msg.text)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border border-charcoal/25 hover:border-charcoal hover:bg-cream transition-colors"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Listen
                        </button>
                        {idx === messages.length - 1 && (
                          <button
                            type="button"
                            onClick={onRegenerate}
                            disabled={loading}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border border-charcoal/25 hover:border-charcoal hover:bg-cream transition-colors disabled:opacity-40"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Regenerate
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {loading && (
          <div className="editorial-card bg-cream-soft p-4 max-w-md flex items-center gap-3">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange border border-charcoal animate-bounce" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow border border-charcoal animate-bounce [animation-delay:120ms]" />
              <span className="w-2.5 h-2.5 rounded-full bg-lavender border border-charcoal animate-bounce [animation-delay:240ms]" />
            </div>
            <span className="text-xs font-bold text-ink">
              Retrieving passages & tables from KLH_Document.pdf…
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="pt-3 shrink-0 space-y-1.5">
        {micNote && (
          <div className="text-xs font-semibold text-orange px-2">{micNote}</div>
        )}
        <div className="flex items-center gap-2 p-2 rounded-full editorial-input shadow-card">
          <button
            type="button"
            onClick={toggleMic}
            title={listening ? 'Stop listening' : 'Speak question'}
            className={`w-10 h-10 rounded-full border-[1.5px] border-charcoal flex items-center justify-center shrink-0 transition-colors ${
              listening ? 'bg-green text-cream-soft animate-pulse' : 'bg-yellow-soft text-charcoal hover:bg-yellow'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? 'Listening… speak your academic question'
                : 'Ask anything about KLH Y25 B.Tech. AI & DS regulations…'
            }
            className="flex-1 bg-transparent text-sm sm:text-[15px] text-charcoal placeholder:text-muted/80 py-1.5 min-w-0 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="h-10 px-5 rounded-full bg-orange hover:bg-orange-hover disabled:opacity-40 text-cream-soft border-[1.5px] border-charcoal font-bold text-sm inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
