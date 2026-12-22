import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, BookOpen, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';

export default function ExamEligibility({ onOpenPdf }) {
  const [attendance, setAttendance] = useState(78);
  const [flags, setFlags] = useState({
    has_medical_condonation: true,
    has_academic_waiver: false,
    is_sports_exempt: false,
    is_summer: false,
    fees_paid: true,
    has_hall_ticket: true,
    withdrawn: false,
    disciplinary_hold: false,
    sem_in_marks_ok: true,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggle = (k) => setFlags((prev) => ({ ...prev, [k]: !prev[k] }));

  const handleCheck = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.checkEligibility({ attendance: Number(attendance), ...flags });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const CHECK_ITEMS = [
    { key: 'fees_paid', label: 'Examination fees paid' },
    { key: 'has_hall_ticket', label: 'Hall ticket issued' },
    { key: 'sem_in_marks_ok', label: 'Minimum continuous Sem-In marks met' },
    { key: 'has_medical_condonation', label: 'Medical condonation docs submitted (within 1 wk)' },
    { key: 'has_academic_waiver', label: 'Academic Excellence Waiver (CGPA & SGPA >= 9.0)' },
    { key: 'is_sports_exempt', label: 'Official Sports Representation exemption' },
    { key: 'is_summer', label: 'This is a Summer Term course' },
    { key: 'withdrawn', label: 'Withdrawn from this course' },
    { key: 'disciplinary_hold', label: 'Active disciplinary hold / act of indiscipline' },
  ];

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-green-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-charcoal" />
          Sem-End Exam Eligibility Checker
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Verify every official eligibility criterion for writing Semester-End Examinations (pp. 12–13).
        </p>
      </div>

      <form onSubmit={handleCheck} className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-charcoal">Course Attendance (%)</label>
            <span className="font-mono font-extrabold text-xl text-orange">{attendance}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={attendance}
            onChange={(e) => setAttendance(Number(e.target.value))}
            className="w-full accent-orange h-2.5 rounded-full cursor-pointer"
          />
          <div className="flex justify-between text-[11px] font-mono text-muted">
            <span>0%</span>
            <span>75% Condonation floor</span>
            <span>85% Required</span>
            <span>100%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {CHECK_ITEMS.map((item) => (
            <label
              key={item.key}
              className={`flex items-start gap-2.5 p-3 rounded-2xl border-[1.5px] cursor-pointer transition-colors ${
                flags[item.key] ? 'bg-yellow-soft border-charcoal' : 'bg-cream border-charcoal/20'
              }`}
            >
              <input
                type="checkbox"
                checked={flags[item.key]}
                onChange={() => toggle(item.key)}
                className="w-4 h-4 mt-0.5 accent-orange shrink-0"
              />
              <span className="text-xs font-semibold text-charcoal leading-snug">{item.label}</span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="editorial-pill px-6 py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm"
        >
          {loading ? 'Checking…' : 'Check Exam Eligibility'}
        </button>
      </form>

      {result && (
        <div
          className={`editorial-card p-6 space-y-4 ${
            result.eligible ? 'bg-green-soft' : 'bg-blush-soft'
          }`}
        >
          <div className="flex items-center gap-3">
            {result.eligible ? (
              <ShieldCheck className="w-8 h-8 text-charcoal shrink-0" />
            ) : (
              <ShieldAlert className="w-8 h-8 text-charcoal shrink-0" />
            )}
            <div>
              <h3 className="font-display font-extrabold text-2xl text-charcoal">
                {result.verdict}
              </h3>
              <p className="text-xs font-mono font-bold text-ink">
                Attendance Marks Eligible: {result.attendance_marks}/5
              </p>
            </div>
          </div>

          {result.blocking_reasons.length > 0 && (
            <ul className="space-y-1.5">
              {result.blocking_reasons.map((r, i) => (
                <li key={i} className="text-sm text-charcoal font-semibold flex gap-2 items-start">
                  <span className="w-2 h-2 rounded-full bg-charcoal mt-2 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          )}

          {result.warnings.length > 0 && (
            <div className="p-3 rounded-2xl bg-yellow-soft border border-charcoal space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i} className="text-xs font-semibold text-charcoal flex gap-2 items-start">
                  <AlertTriangle className="w-4 h-4 text-orange shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {result.citations.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onOpenPdf(c.page)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-soft border border-charcoal text-xs font-bold hover:bg-white"
              >
                <BookOpen className="w-3.5 h-3.5 text-lavender" />
                p.{c.page} · {c.section}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
