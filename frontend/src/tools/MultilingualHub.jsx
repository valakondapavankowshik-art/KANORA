import React, { useState } from 'react';
import { Globe2, Send, Volume2, BookOpen } from 'lucide-react';
import { api } from '../api/client';

const LANGS = [
  {
    code: 'en',
    label: 'English',
    speech: 'en-IN',
    samples: [
      'What is the minimum attendance for promotion?',
      'What grade does 72% get under absolute grading?',
    ],
  },
  {
    code: 'te',
    label: 'తెలుగు (Telugu)',
    speech: 'te-IN',
    samples: [
      'కనీస attendance శాతం ఎంత? (Minimum attendance)',
      'Branch transfer eligibility ఏంటి?',
    ],
  },
  {
    code: 'hi',
    label: 'हिन्दी (Hindi)',
    speech: 'hi-IN',
    samples: [
      'Minimum attendance और condonation नियम क्या हैं?',
      'Minor degree और Double Major में कितने extra credits चाहिए?',
    ],
  },
];

export default function MultilingualHub({ onSelectCitation }) {
  const [lang, setLang] = useState('te');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);

  const cur = LANGS.find((l) => l.code === lang) || LANGS[0];

  const ask = async (text) => {
    const q = (text ?? query).trim();
    if (!q) return;
    setLoading(true);
    try {
      const res = await api.chat(q, lang, 5);
      setResponse(res);
    } finally {
      setLoading(false);
    }
  };

  const speak = () => {
    if (!response || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(response.answer.replace(/\*\*/g, '').replace(/\*/g, ''));
    u.lang = cur.speech;
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-lavender-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <Globe2 className="w-6 h-6 text-lavender" />
          Multilingual Conversations
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Query KLH regulations in English, Telugu (తెలుగు) or Hindi (हिन्दी) with grounded citations and speech playback.
        </p>
      </div>

      <div className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => {
                setLang(l.code);
                setResponse(null);
              }}
              className={`editorial-pill px-4 py-2 text-xs font-bold ${
                lang === l.code ? 'bg-lavender text-cream-soft' : 'bg-cream text-charcoal hover:bg-yellow-soft'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {cur.samples.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setQuery(s);
                ask(s);
              }}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-yellow-soft border border-charcoal hover:bg-yellow"
            >
              {s}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
          className="flex items-center gap-2 p-1.5 rounded-full editorial-input shadow-pill"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Ask in ${cur.label}…`}
            className="flex-1 bg-transparent px-3 py-1.5 text-sm text-charcoal focus:outline-none min-w-0"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-4 py-2 rounded-full bg-orange text-cream-soft text-xs font-bold border border-charcoal inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" /> {loading ? 'Asking…' : 'Ask'}
          </button>
        </form>
      </div>

      {response && (
        <div className="editorial-card bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-green-soft border border-charcoal">
              {cur.label} · {response.provider}
            </span>
            <button onClick={speak} className="editorial-pill px-3 py-1 bg-cream text-xs font-bold inline-flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5" /> Speak Answer
            </button>
          </div>
          <p className="text-sm text-ink whitespace-pre-line leading-relaxed">
            {response.answer.replace(/\*\*/g, '').replace(/\*/g, '')}
          </p>
          {response.citations?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {response.citations.map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectCitation(c, response.citations)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-lavender-soft border border-charcoal text-xs font-bold hover:bg-yellow-soft"
                >
                  <BookOpen className="w-3.5 h-3.5" /> p.{c.page_number} · {c.section.slice(0, 28)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
