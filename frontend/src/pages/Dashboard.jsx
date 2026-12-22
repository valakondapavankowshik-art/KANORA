import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquare,
  Mic,
  Search,
  BookOpen,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Globe2,
} from 'lucide-react';
import { HeroIllustration } from '../components/Illustrations';
import ModuleCard from '../components/ModuleCard';
import { MODULES, SUGGESTED_QUESTIONS } from '../data/modules';

export default function Dashboard({ onNavigate, onAskQuick, onOpenPdf, stats }) {
  const [quickQuery, setQuickQuery] = useState('');

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    setQuickQuery('');
    onAskQuick(q);
  };

  const handleOpenModule = (mod) => {
    onNavigate(mod.route, mod.toolId || null);
  };

  return (
    <div className="space-y-7">
      {/* Large Illustrated Welcome Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="editorial-card bg-cream-soft overflow-hidden relative"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 lg:p-10 items-center">
          <div className="lg:col-span-7 space-y-5 relative z-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow border-[1.5px] border-charcoal text-xs font-bold text-charcoal">
                <Sparkles className="w-3.5 h-3.5" />
                Y25 B.Tech. AI & DS Regulations
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-soft border-[1.5px] border-charcoal text-xs font-bold text-charcoal">
                <ShieldCheck className="w-3.5 h-3.5 text-green" />
                Source-Grounded RAG
              </span>
            </div>

            <div>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[54px] leading-[1.03] text-charcoal tracking-tight">
                Meet{' '}
                <span className="inline-block px-3 py-0.5 rounded-2xl bg-orange text-cream-soft border-[2px] border-charcoal shadow-pill -rotate-1">
                  KANORA
                </span>
              </h1>
              <p className="font-display font-semibold text-lg sm:text-2xl text-ink mt-3">
                Your Intelligent Academic Companion.
              </p>
              <p className="text-sm sm:text-[15px] text-muted mt-2 max-w-xl leading-relaxed">
                Ask any question about attendance, grading, exams, credits, branch transfer, or campus rules — backed by exact citations and live PDF page previews from <span className="font-mono text-charcoal font-semibold">KLH_Document.pdf</span>.
              </p>
            </div>

            {/* Prominent Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="editorial-pill inline-flex items-center gap-2.5 px-6 py-3.5 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm sm:text-base"
              >
                <MessageSquare className="w-5 h-5" />
                Ask KANORA
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('voice')}
                className="editorial-pill inline-flex items-center gap-2.5 px-6 py-3.5 bg-lavender hover:opacity-95 text-cream-soft font-bold text-sm sm:text-base"
              >
                <Mic className="w-5 h-5" />
                Start Voice Chat
              </button>
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="editorial-pill inline-flex items-center gap-2 px-5 py-3.5 bg-yellow hover:bg-yellow-soft text-charcoal font-bold text-sm"
              >
                <BookOpen className="w-4 h-4" />
                Document Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigate('classroom')}
                className="editorial-pill inline-flex items-center gap-2 px-5 py-3.5 bg-green-soft hover:bg-green hover:text-cream-soft text-charcoal font-bold text-sm"
              >
                <Sparkles className="w-4 h-4" />
                AI Classroom
              </button>
            </div>

            {/* Quick inline question bar */}
            <form onSubmit={handleQuickSubmit} className="pt-2 max-w-xl">
              <div className="flex items-center gap-2 p-1.5 rounded-full editorial-input shadow-pill">
                <Search className="w-4 h-4 text-muted ml-3 shrink-0" />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Try: What grade does 72% get under absolute grading?"
                  className="flex-1 bg-transparent text-sm text-charcoal placeholder:text-muted/80 py-1.5 min-w-0 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 px-4 py-2 rounded-full bg-charcoal text-cream-soft text-xs font-bold hover:bg-orange transition-colors"
                >
                  Ask
                </button>
              </div>
            </form>
          </div>

          {/* Original Editorial Hero Illustration */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full max-w-[380px] sm:max-w-[420px]"
            >
              <HeroIllustration className="w-full h-auto" />
            </motion.div>
          </div>
        </div>

        {/* Bottom Stats Strip */}
        <div className="border-t-[1.5px] border-charcoal bg-cream-deep/60 px-6 sm:px-8 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="font-display font-extrabold text-xl text-charcoal">
              {stats?.pages ?? 28} Pages
            </div>
            <div className="text-[11px] font-medium text-muted">Pages 2–29 Indexed</div>
          </div>
          <div>
            <div className="font-display font-extrabold text-xl text-charcoal">
              {stats?.chunks ?? '196+'} Chunks
            </div>
            <div className="text-[11px] font-medium text-muted">Text + Table-Aware RAG</div>
          </div>
          <div>
            <div className="font-display font-extrabold text-xl text-charcoal flex items-center gap-1.5">
              12 Modules
            </div>
            <div className="text-[11px] font-medium text-muted">Calculators, Voice & PDF</div>
          </div>
          <div>
            <div className="font-display font-extrabold text-xl text-charcoal flex items-center gap-1.5">
              <Globe2 className="w-4 h-4 text-lavender" /> EN · తె · हि
            </div>
            <div className="text-[11px] font-medium text-muted">Voice & Multilingual Ready</div>
          </div>
        </div>
      </motion.section>

      {/* Popular Official Test Query Chips */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg text-charcoal">
            Quick Official Test Queries
          </h2>
          <button
            onClick={() => onNavigate('tools', 'verification')}
            className="text-xs font-bold text-orange hover:underline inline-flex items-center gap-1"
          >
            Run all 10 live <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.slice(0, 5).map((q, idx) => (
            <button
              key={idx}
              onClick={() => onAskQuick(q)}
              className="text-left text-xs font-semibold px-3.5 py-2 rounded-full bg-cream-soft border-[1.5px] border-charcoal hover:bg-yellow-soft transition-colors shadow-[0_2px_0_0_#202020]"
            >
              <span className="font-mono text-orange font-bold mr-1.5">Q{idx + 1}</span>
              {q.length > 68 ? q.slice(0, 68) + '…' : q}
            </button>
          ))}
        </div>
      </section>

      {/* Colorful 12-Module Bento Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal">
              Academic Workspace Modules
            </h2>
            <p className="text-sm text-muted mt-0.5">
              12 purpose-built modules grounded in official KLEF Y25 B.Tech. AI & DS regulations.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-cream-soft border border-charcoal">
            Click any card to launch
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {MODULES.map((mod, idx) => (
            <ModuleCard key={mod.id} module={mod} onOpen={handleOpenModule} index={idx} />
          ))}
        </div>
      </section>

      {/* Team Kanora — Founders & Creators */}
      <section className="editorial-card bg-cream-soft p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange text-cream-soft border-[1.5px] border-charcoal text-[11px] font-bold">
                Team: Kanora
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-soft border-[1.5px] border-charcoal text-[11px] font-bold text-charcoal">
                AUDITORIUM
              </span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal">
              Founders of KANORA
            </h2>
            <p className="text-sm text-muted mt-0.5">
              Conceptualized, designed & built with care for KL Deemed to be University students.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-green-soft border border-charcoal">
            GENesis AI 1.0 Hackathon
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { id: '2510030064', name: 'Patlolla Harini', initials: 'PH', bg: '#FFE3D8', badge: '#FF6330' },
            { id: '2510030042', name: 'Sravya Kusetty', initials: 'SK', bg: '#EBE2F8', badge: '#9875C9' },
            { id: '2510030143', name: 'Charitha', initials: 'CH', bg: '#FFF3C4', badge: '#FFD34D' },
            { id: '2510039434', name: 'Manisha', initials: 'MA', bg: '#DCF2E5', badge: '#67B98B' },
          ].map((member) => (
            <div
              key={member.id}
              className="p-4 rounded-2xl border-[1.5px] border-charcoal shadow-pill flex items-center gap-3.5 transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: member.bg }}
            >
              <div
                className="w-11 h-11 rounded-2xl border-[1.5px] border-charcoal flex items-center justify-center font-display font-extrabold text-sm text-charcoal shrink-0"
                style={{ backgroundColor: member.badge }}
              >
                {member.initials}
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-base text-charcoal truncate">
                  {member.name}
                </div>
                <div className="font-mono text-xs font-semibold text-ink/80 mt-0.5">
                  {member.id}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
