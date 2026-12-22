import React, { useState } from 'react';
import { History, MessageSquare, Trash2, Search, ArrowRight } from 'lucide-react';

export default function HistoryPage({ sessions, onResume, onDelete, onClearAll, onNewChat }) {
  const [search, setSearch] = useState('');

  const filtered = sessions.filter((s) =>
    (s.title + ' ' + s.messages.map((m) => m.text).join(' '))
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal flex items-center gap-2.5">
            <History className="w-7 h-7 text-orange" />
            Conversation History
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Saved locally in your browser — click any session to resume with its citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="editorial-pill px-4 py-2 bg-blush-soft text-xs font-bold text-charcoal inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear All
            </button>
          )}
          <button
            type="button"
            onClick={onNewChat}
            className="editorial-pill px-4 py-2 bg-orange text-cream-soft text-xs font-bold"
          >
            New Chat
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 p-2 rounded-full editorial-input shadow-pill max-w-md">
        <Search className="w-4 h-4 text-muted ml-2 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search past conversations…"
          className="flex-1 bg-transparent text-sm text-charcoal focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="editorial-card bg-cream-soft p-10 text-center space-y-3">
          <MessageSquare className="w-10 h-10 text-lavender mx-auto" />
          <h3 className="font-display font-bold text-lg text-charcoal">No saved conversations yet</h3>
          <p className="text-sm text-muted">
            Ask KANORA a question in Chat or Voice Space and your sessions will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="editorial-card bg-cream-soft p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-yellow-soft/40 transition-colors"
            >
              <button
                type="button"
                onClick={() => onResume(s.id)}
                className="text-left flex-1 min-w-0"
              >
                <div className="font-display font-bold text-base text-charcoal truncate">
                  {s.title}
                </div>
                <div className="text-xs text-muted mt-1 flex flex-wrap items-center gap-2 font-mono">
                  <span>{new Date(s.updatedAt).toLocaleString()}</span>
                  <span>·</span>
                  <span>{s.messages.length} msgs</span>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onResume(s.id)}
                  className="editorial-pill px-3.5 py-1.5 bg-green-soft text-xs font-bold text-charcoal inline-flex items-center gap-1"
                >
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(s.id)}
                  className="p-2 rounded-full border border-charcoal/30 hover:bg-blush-soft transition-colors text-charcoal"
                  title="Delete conversation"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
