import React, { useState } from 'react';
import { BarChart3, Plus, Trash2, BookOpen, Award } from 'lucide-react';
import { api } from '../api/client';

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F', 'AB'];

const INITIAL_COURSES = [
  { code: '25AI2101', title: 'Machine Learning Foundations', credits: 4, marks: 82 },
  { code: '25AI2102', title: 'Data Structures & Algorithms', credits: 4, marks: 72 },
  { code: '25AI2103', title: 'Probability & Statistics', credits: 3, marks: 88 },
  { code: '25AI2104', title: 'Database Management Systems', credits: 3, marks: 76 },
  { code: '25AI2105', title: 'Design Thinking & IKS', credits: 2, marks: 91 },
];

export default function GpaCalculator({ onOpenPdf }) {
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [prevCredits, setPrevCredits] = useState(22);
  const [prevCgpa, setPrevCgpa] = useState(7.9);
  const [mode, setMode] = useState('marks'); // 'marks' | 'grade'
  const [allFirstAttempt, setAllFirstAttempt] = useState(true);
  const [usedSupp, setUsedSupp] = useState(false);
  const [usedBetterment, setUsedBetterment] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const updateCourse = (idx, key, val) => {
    setCourses((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [key]: val } : c))
    );
  };

  const addCourse = () => {
    setCourses((prev) => [
      ...prev,
      { code: `NEW${prev.length + 1}`, title: 'New Course', credits: 3, marks: 75, grade: 'A' },
    ]);
  };

  const removeCourse = (idx) => {
    setCourses((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        courses: courses.map((c) => ({
          code: c.code,
          title: c.title,
          credits: Number(c.credits) || 1,
          marks: mode === 'marks' ? Number(c.marks ?? 0) : null,
          grade: mode === 'grade' ? c.grade || 'A' : null,
        })),
        previous_credits: Number(prevCredits) || 0,
        previous_cgpa: Number(prevCgpa) || 0,
        all_first_attempt: allFirstAttempt,
        used_supplementary: usedSupp,
        used_betterment: usedBetterment,
        completed_in_min_duration: true,
      };
      const res = await api.calcGpa(payload);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-sky-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-charcoal" />
          SGPA & CGPA Calculator
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Uses the official KLEF 10-point absolute grading table (O=10 down to P=4, F=0, p. 16) plus Award of Class & Medals rules (p. 11).
        </p>
      </div>

      <form onSubmit={handleCalculate} className="editorial-card bg-cream-soft p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border-[1.5px] border-charcoal bg-cream p-0.5">
            <button
              type="button"
              onClick={() => setMode('marks')}
              className={`px-3 py-1 rounded-full text-xs font-bold ${mode === 'marks' ? 'bg-charcoal text-cream-soft' : 'text-ink'}`}
            >
              By Marks (%)
            </button>
            <button
              type="button"
              onClick={() => setMode('grade')}
              className={`px-3 py-1 rounded-full text-xs font-bold ${mode === 'grade' ? 'bg-charcoal text-cream-soft' : 'text-ink'}`}
            >
              By Letter Grade
            </button>
          </div>
          <button
            type="button"
            onClick={addCourse}
            className="editorial-pill px-3.5 py-1.5 bg-yellow-soft text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Course
          </button>
        </div>

        <div className="space-y-2.5">
          {courses.map((c, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-cream border border-charcoal/15">
              <input
                type="text"
                value={c.title}
                onChange={(e) => updateCourse(idx, 'title', e.target.value)}
                placeholder="Course Name"
                className="col-span-12 sm:col-span-5 px-3 py-1.5 rounded-xl editorial-input text-xs font-medium"
              />
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                value={c.credits}
                onChange={(e) => updateCourse(idx, 'credits', e.target.value)}
                className="col-span-4 sm:col-span-3 px-2.5 py-1.5 rounded-xl editorial-input text-xs font-mono"
                title="Credits"
              />
              {mode === 'marks' ? (
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={c.marks ?? 75}
                  onChange={(e) => updateCourse(idx, 'marks', e.target.value)}
                  className="col-span-6 sm:col-span-3 px-2.5 py-1.5 rounded-xl editorial-input text-xs font-mono"
                  placeholder="Marks %"
                />
              ) : (
                <select
                  value={c.grade || 'A'}
                  onChange={(e) => updateCourse(idx, 'grade', e.target.value)}
                  className="col-span-6 sm:col-span-3 px-2.5 py-1.5 rounded-xl editorial-input text-xs font-bold"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => removeCourse(idx)}
                disabled={courses.length <= 1}
                className="col-span-2 sm:col-span-1 p-1.5 rounded-xl hover:bg-blush-soft disabled:opacity-30 flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4 text-charcoal" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-ink">Prev. Credits</span>
            <input
              type="number"
              min="0"
              value={prevCredits}
              onChange={(e) => setPrevCredits(e.target.value)}
              className="w-full px-3 py-2 rounded-xl editorial-input text-xs font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-ink">Prev. CGPA</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={prevCgpa}
              onChange={(e) => setPrevCgpa(e.target.value)}
              className="w-full px-3 py-2 rounded-xl editorial-input text-xs font-mono"
            />
          </label>
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-cream border border-charcoal/20 cursor-pointer self-end h-[36px]">
            <input type="checkbox" checked={allFirstAttempt} onChange={(e) => setAllFirstAttempt(e.target.checked)} className="accent-orange" />
            <span className="text-[11px] font-bold">1st Attempt</span>
          </label>
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-cream border border-charcoal/20 cursor-pointer self-end h-[36px]">
            <input type="checkbox" checked={usedSupp} onChange={(e) => setUsedSupp(e.target.checked)} className="accent-orange" />
            <span className="text-[11px] font-bold">Used Supply</span>
          </label>
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-cream border border-charcoal/20 cursor-pointer self-end h-[36px]">
            <input type="checkbox" checked={usedBetterment} onChange={(e) => setUsedBetterment(e.target.checked)} className="accent-orange" />
            <span className="text-[11px] font-bold">Betterment</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="editorial-pill px-6 py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm"
        >
          {loading ? 'Calculating…' : 'Calculate SGPA & CGPA'}
        </button>
      </form>

      {result && (
        <div className="editorial-card bg-cream-soft p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-yellow-soft border-[1.5px] border-charcoal">
              <div className="text-[11px] font-bold uppercase text-muted">Semester GPA</div>
              <div className="font-display font-extrabold text-4xl text-charcoal mt-1">{result.sgpa.toFixed(2)}</div>
              <div className="text-xs font-mono text-ink mt-1">{result.semester_credits} credits</div>
            </div>
            <div className="p-4 rounded-2xl bg-green-soft border-[1.5px] border-charcoal">
              <div className="text-[11px] font-bold uppercase text-muted">Cumulative GPA</div>
              <div className="font-display font-extrabold text-4xl text-charcoal mt-1">{result.cgpa.toFixed(2)}</div>
              <div className="text-xs font-mono text-ink mt-1">{result.cumulative_credits} total cr</div>
            </div>
            <div className="p-4 rounded-2xl bg-lavender-soft border-[1.5px] border-charcoal flex flex-col justify-between">
              <div className="text-[11px] font-bold uppercase text-muted flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-lavender" /> Award of Class
              </div>
              <div className="font-display font-bold text-lg text-charcoal leading-tight mt-1">
                {result.award_class}
              </div>
              <div className="text-[11px] font-semibold text-ink mt-1">
                Medal: {result.medal_eligible ? 'Eligible' : 'Not eligible'} · Honors: {result.honors_eligible_betterment ? 'Allowed' : 'Forfeited (Betterment)'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border-[1.5px] border-charcoal">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-charcoal text-cream-soft">
                  <th className="p-2.5 text-left">Course</th>
                  <th className="p-2.5 text-center">Cr</th>
                  <th className="p-2.5 text-center">Grade</th>
                  <th className="p-2.5 text-center">GP</th>
                  <th className="p-2.5 text-center">Credit Pts</th>
                  <th className="p-2.5 text-left">Performance</th>
                </tr>
              </thead>
              <tbody>
                {result.courses.map((c, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-cream-soft'}>
                    <td className="p-2.5 font-semibold text-charcoal">{c.title || c.code}</td>
                    <td className="p-2.5 text-center font-mono">{c.credits}</td>
                    <td className="p-2.5 text-center font-bold text-orange">{c.letter}</td>
                    <td className="p-2.5 text-center font-mono">{c.grade_point}</td>
                    <td className="p-2.5 text-center font-mono">{c.credit_points}</td>
                    <td className="p-2.5 text-muted">{c.performance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-2">
            {result.citations.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onOpenPdf(c.page)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream border border-charcoal text-xs font-bold hover:bg-yellow-soft"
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
