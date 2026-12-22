import React, { useState } from 'react';
import { Layers, BookOpen, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';

export default function CreditPlanner({ onOpenPdf }) {
  const [term, setTerm] = useState('regular');
  const [planned, setPlanned] = useState(24);
  const [cgpa, setCgpa] = useState(8.1);
  const [flexibility, setFlexibility] = useState('honors');
  const [addon, setAddon] = useState('minor');
  const [moocs, setMoocs] = useState(12);
  const [result, setResult] = useState(null);

  const handlePlan = async (e) => {
    e.preventDefault();
    const res = await api.planCredits({
      term,
      planned_credits: Number(planned),
      current_cgpa: Number(cgpa),
      selected_flexibility: flexibility,
      selected_addon: addon,
      mooc_credits_planned: Number(moocs),
      min_grad_credits: 160,
    });
    setResult(res);
  };

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-sky-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <Layers className="w-6 h-6 text-charcoal" />
          Academic Credit Planner & Degree Designer
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Validate regular (22–24 rec, max 30) & summer (max 12) loads, Honors (+20), Minor (+20), Double Major (+40) & MOOCs credits (pp. 5–7, 19).
        </p>
      </div>

      <form onSubmit={handlePlan} className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Academic Term</span>
            <select value={term} onChange={(e) => setTerm(e.target.value)} className="w-full px-3 py-2.5 rounded-xl editorial-input text-sm font-semibold">
              <option value="regular">Regular Semester (max 30)</option>
              <option value="summer">Summer Term (max 12)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Planned Term Credits</span>
            <input type="number" min="0" max="45" value={planned} onChange={(e) => setPlanned(e.target.value)} className="w-full px-3 py-2.5 rounded-xl editorial-input text-sm font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Current CGPA</span>
            <input type="number" step="0.01" min="0" max="10" value={cgpa} onChange={(e) => setCgpa(e.target.value)} className="w-full px-3 py-2.5 rounded-xl editorial-input text-sm font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Major Flexibility</span>
            <select value={flexibility} onChange={(e) => setFlexibility(e.target.value)} className="w-full px-3 py-2.5 rounded-xl editorial-input text-sm font-semibold">
              <option value="none">None (Regular B.Tech.)</option>
              <option value="honors">Honors (+20 cr)</option>
              <option value="research">Honors through Research (+20 cr)</option>
              <option value="innovation">Honors through Innovation (+20 cr)</option>
              <option value="experiential">Honors through Experiential Learning (+20 cr)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Program Add-On</span>
            <select value={addon} onChange={(e) => setAddon(e.target.value)} className="w-full px-3 py-2.5 rounded-xl editorial-input text-sm font-semibold">
              <option value="none">None</option>
              <option value="specialization">Specialization (5 PECs same track)</option>
              <option value="minor">Minor (+20 cr, other discipline)</option>
              <option value="double_major">Double Major (+40 cr, second major)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">MOOCs Credits Planned</span>
            <input type="number" min="0" max="60" value={moocs} onChange={(e) => setMoocs(e.target.value)} className="w-full px-3 py-2.5 rounded-xl editorial-input text-sm font-mono" />
          </label>
        </div>

        <button type="submit" className="editorial-pill px-6 py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm">
          Evaluate Credit Plan
        </button>
      </form>

      {result && (
        <div className="editorial-card bg-cream-soft p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-yellow-soft border-[1.5px] border-charcoal">
            <div className="text-[11px] font-bold uppercase text-muted">Designed Degree Title (Matrix, p. 5)</div>
            <div className="font-display font-extrabold text-2xl text-charcoal mt-1">{result.degree_title}</div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white border-[1.5px] border-charcoal">
              <div className="text-[10px] font-bold uppercase text-muted">Term Cap</div>
              <div className="font-display font-extrabold text-2xl text-charcoal">{result.max_allowed} cr</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border-[1.5px] border-charcoal">
              <div className="text-[10px] font-bold uppercase text-muted">Extra Flex/Add-On</div>
              <div className="font-display font-extrabold text-2xl text-orange">+{result.extra_credits_flexibility + result.extra_credits_addon} cr</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border-[1.5px] border-charcoal">
              <div className="text-[10px] font-bold uppercase text-muted">Total Degree Min</div>
              <div className="font-display font-extrabold text-2xl text-charcoal">{result.total_credits_required} cr</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border-[1.5px] border-charcoal">
              <div className="text-[10px] font-bold uppercase text-muted">Global Certs Req.</div>
              <div className="font-display font-extrabold text-2xl text-lavender">{result.required_global_certs}</div>
            </div>
          </div>

          {result.warnings.map((w, i) => (
            <div key={i} className="p-3 rounded-2xl bg-blush-soft border border-charcoal text-xs font-bold flex gap-2 items-center">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {w}
            </div>
          ))}
          {result.notes.map((n, i) => (
            <div key={i} className="p-3 rounded-2xl bg-green-soft border border-charcoal text-xs font-semibold flex gap-2 items-center">
              <CheckCircle2 className="w-4 h-4 text-green shrink-0" /> {n}
            </div>
          ))}

          <div className="flex flex-wrap gap-2">
            {result.citations.map((c, i) => (
              <button key={i} type="button" onClick={() => onOpenPdf(c.page)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream border border-charcoal text-xs font-bold hover:bg-yellow-soft">
                <BookOpen className="w-3.5 h-3.5 text-lavender" /> p.{c.page} · {c.section}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
