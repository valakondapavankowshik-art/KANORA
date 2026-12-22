import React, { useState } from 'react';
import { Calculator, BookOpen, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '../api/client';

const DEFAULT_COMPONENTS = [
  { name: 'Lecture (L)', credits: 3, attended: 36, conducted: 45 },
  { name: 'Tutorial (T)', credits: 1, attended: 12, conducted: 15 },
  { name: 'Practical (P)', credits: 1, attended: 14, conducted: 15 },
  { name: 'Skill (S)', credits: 0.5, attended: 12, conducted: 15 },
];

export default function AttendanceCalc({ onOpenPdf }) {
  const [components, setComponents] = useState(DEFAULT_COMPONENTS);
  const [prevCgpa, setPrevCgpa] = useState(7.8);
  const [prevSgpa, setPrevSgpa] = useState(8.1);
  const [isSummer, setIsSummer] = useState(false);
  const [isSports, setIsSports] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateRow = (i, key, val) => {
    setComponents((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [key]: Math.max(0, Number(val) || 0) } : row))
    );
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.calcAttendance({
        components,
        previous_cgpa: Number(prevCgpa),
        previous_sgpa: Number(prevSgpa),
        is_summer: isSummer,
        is_sports_rep: isSports,
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const badgeTone =
    !result
      ? ''
      : result.status === 'PROMOTED' || result.status === 'WAIVER_ELIGIBLE' || result.status === 'EXEMPT_SPORTS'
      ? 'bg-green-soft'
      : result.status === 'CONDONATION'
      ? 'bg-yellow-soft'
      : 'bg-blush-soft';

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-yellow-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <Calculator className="w-6 h-6 text-orange" />
          LTPS Attendance Calculator
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Calculates credit-weighted attendance across Lecture, Tutorial, Practical & Skill components per KLH regulations (p. 12).
        </p>
      </div>

      <form onSubmit={handleCalculate} className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-sm border-collapse">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted border-b border-charcoal/20">
                <th className="py-2 pr-3">Component</th>
                <th className="py-2 px-2">Credits</th>
                <th className="py-2 px-2">Attended</th>
                <th className="py-2 px-2">Conducted</th>
                <th className="py-2 pl-2 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {components.map((row, i) => {
                const pct = row.conducted > 0 ? Math.min(100, (row.attended / row.conducted) * 100) : 0;
                return (
                  <tr key={row.name} className="border-b border-charcoal/10">
                    <td className="py-3 pr-3 font-bold text-charcoal">{row.name}</td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.25"
                        value={row.credits}
                        onChange={(e) => updateRow(i, 'credits', e.target.value)}
                        className="w-20 px-2.5 py-1.5 rounded-xl editorial-input font-mono text-xs"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={row.attended}
                        onChange={(e) => updateRow(i, 'attended', e.target.value)}
                        className="w-20 px-2.5 py-1.5 rounded-xl editorial-input font-mono text-xs"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={row.conducted}
                        onChange={(e) => updateRow(i, 'conducted', e.target.value)}
                        className="w-20 px-2.5 py-1.5 rounded-xl editorial-input font-mono text-xs"
                      />
                    </td>
                    <td className="py-2 pl-2 text-right font-mono font-bold text-xs text-charcoal">
                      {pct.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Prev. CGPA</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={prevCgpa}
              onChange={(e) => setPrevCgpa(e.target.value)}
              className="w-full px-3 py-2 rounded-xl editorial-input text-sm font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold text-ink">Prev. SGPA</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={prevSgpa}
              onChange={(e) => setPrevSgpa(e.target.value)}
              className="w-full px-3 py-2 rounded-xl editorial-input text-sm font-mono"
            />
          </label>
          <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-cream border border-charcoal/25 cursor-pointer self-end h-[42px]">
            <input
              type="checkbox"
              checked={isSummer}
              onChange={(e) => setIsSummer(e.target.checked)}
              className="w-4 h-4 accent-orange"
            />
            <span className="text-xs font-bold text-charcoal">Summer Term</span>
          </label>
          <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-cream border border-charcoal/25 cursor-pointer self-end h-[42px]">
            <input
              type="checkbox"
              checked={isSports}
              onChange={(e) => setIsSports(e.target.checked)}
              className="w-4 h-4 accent-orange"
            />
            <span className="text-xs font-bold text-charcoal">Sports Rep</span>
          </label>
        </div>

        {error && <div className="text-xs font-bold text-orange">{error}</div>}

        <button
          type="submit"
          disabled={loading}
          className="editorial-pill px-6 py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm"
        >
          {loading ? 'Calculating…' : 'Calculate Attendance'}
        </button>
      </form>

      {result && (
        <div className={`editorial-card p-6 space-y-4 ${badgeTone}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-charcoal/80">
                {result.status === 'PROMOTED' || result.status === 'WAIVER_ELIGIBLE' || result.status === 'EXEMPT_SPORTS' ? (
                  <CheckCircle2 className="w-4 h-4 text-green" />
                ) : result.status === 'CONDONATION' ? (
                  <AlertTriangle className="w-4 h-4 text-orange" />
                ) : (
                  <XCircle className="w-4 h-4 text-charcoal" />
                )}
                {result.label}
              </div>
              <div className="font-display font-extrabold text-5xl text-charcoal mt-1">
                {result.overall_percentage}%
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="px-4 py-2.5 rounded-2xl bg-cream-soft border-[1.5px] border-charcoal">
                <div className="font-display font-extrabold text-2xl text-charcoal">
                  {result.attendance_marks}/5
                </div>
                <div className="text-[10px] font-bold text-muted uppercase">Bonus Marks</div>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-cream-soft border-[1.5px] border-charcoal">
                <div className="font-display font-extrabold text-2xl text-charcoal">
                  {result.overall_percentage < 85 ? result.classes_needed_for_85 : result.classes_can_miss_above_85}
                </div>
                <div className="text-[10px] font-bold text-muted uppercase">
                  {result.overall_percentage < 85 ? 'Need for 85%' : 'Can Miss (85%)'}
                </div>
              </div>
            </div>
          </div>

          <p className="text-sm text-ink leading-relaxed font-medium">{result.guidance}</p>

          <button
            type="button"
            onClick={() => onOpenPdf(result.citation.page)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-soft border-[1.5px] border-charcoal text-xs font-bold hover:bg-white"
          >
            <BookOpen className="w-3.5 h-3.5 text-lavender" />
            Source: p. {result.citation.page} · {result.citation.section}
          </button>
        </div>
      )}
    </div>
  );
}
