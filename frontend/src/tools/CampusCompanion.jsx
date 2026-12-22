import React, { useEffect, useState } from 'react';
import { Users, Compass, BookOpen, Sparkles } from 'lucide-react';
import { api } from '../api/client';

export default function CampusCompanion({ onOpenPdf }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.getCompanion().then(setData).catch(() => {});
  }, []);

  if (!data) {
    return <div className="p-8 text-center text-sm text-muted">Loading campus companion…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-yellow-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <Users className="w-6 h-6 text-orange" />
          Virtual Campus Companion
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Your quick guide to the KLEF Mentor-Mentee scheme, DACB/CACB/ACB counselling, Social Immersive Learning (SIL), and university authorities (pp. 8, 19–21).
        </p>
      </div>

      {/* Mentor-Mentee Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="editorial-card bg-cream-soft p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-orange">Mentor Ratio</div>
          <p className="text-sm font-bold text-charcoal">{data.mentor_ratio}</p>
        </div>
        <div className="editorial-card bg-cream-soft p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-lavender">First Year vs Later</div>
          <p className="text-xs text-ink leading-relaxed">{data.first_year} {data.second_year_on}</p>
        </div>
        <div className="editorial-card bg-cream-soft p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-green">Fortnightly Updates</div>
          <p className="text-xs text-ink leading-relaxed">{data.reporting}</p>
        </div>
      </div>

      {/* 3 Counselling Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data.pillars.map((p) => (
          <div key={p.name} className="editorial-card bg-cream-soft p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full border border-charcoal text-xs font-bold text-cream-soft" style={{ backgroundColor: p.color }}>
                {p.name}
              </span>
              <button onClick={() => onOpenPdf(p.page)} className="text-[11px] font-mono font-bold text-muted hover:text-orange">
                p.{p.page}
              </button>
            </div>
            <ul className="space-y-1.5">
              {p.points.map((pt, i) => (
                <li key={i} className="text-xs text-ink flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 bg-charcoal" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Key Authorities */}
      <div className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-3">
        <h3 className="font-display font-bold text-lg text-charcoal flex items-center gap-2">
          <Compass className="w-5 h-5 text-lavender" /> Who Approves What?
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.authorities.map((a) => (
            <div key={a.role} className="p-3.5 rounded-2xl bg-white border border-charcoal/25">
              <div className="text-sm font-bold text-charcoal">{a.role}</div>
              <p className="text-xs text-muted mt-1 leading-relaxed">{a.scope}</p>
            </div>
          ))}
        </div>
      </div>

      {/* SIL & ACB */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="editorial-card bg-green-soft/70 p-5 space-y-2.5">
          <h3 className="font-display font-bold text-base text-charcoal flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Social Immersive Learning (SIL) Events
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.sil_categories.map((cat) => (
              <span key={cat} className="px-3 py-1 rounded-full bg-cream-soft border border-charcoal text-xs font-semibold">
                {cat}
              </span>
            ))}
          </div>
          <button onClick={() => onOpenPdf(8)} className="inline-flex items-center gap-1 text-xs font-bold text-charcoal hover:underline">
            <BookOpen className="w-3.5 h-3.5" /> Read SIL details (p. 8)
          </button>
        </div>

        <div className="editorial-card bg-blush-soft/70 p-5 space-y-2">
          <h3 className="font-display font-bold text-base text-charcoal">
            Academic Counselling Board (ACB) Triggers
          </h3>
          <ul className="space-y-1.5">
            {data.acb_triggers.map((t, i) => (
              <li key={i} className="text-xs font-medium text-charcoal flex gap-2 items-start">
                <span className="w-1.5 h-1.5 rounded-full bg-charcoal mt-1.5 shrink-0" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <button onClick={() => onOpenPdf(21)} className="inline-flex items-center gap-1 text-xs font-bold text-charcoal hover:underline">
            <BookOpen className="w-3.5 h-3.5" /> Read ACB policy (p. 21)
          </button>
        </div>
      </div>
    </div>
  );
}
