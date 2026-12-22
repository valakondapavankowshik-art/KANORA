import React, { useState } from 'react';
import { Mail, Copy, Check, Download, Printer } from 'lucide-react';
import { api } from '../api/client';

const LETTER_TYPES = [
  { id: 'condonation', label: 'Medical Condonation' },
  { id: 'waiver', label: 'Attendance Waiver (9.0+)' },
  { id: 'branch_transfer', label: 'Branch Transfer' },
  { id: 'deceleration', label: 'Deceleration Request' },
  { id: 're_registration', label: 'Course Re-Registration' },
  { id: 'mooc_approval', label: 'MOOCs Prior Approval' },
  { id: 'makeup_exam', label: 'Make-up Exam Request' },
];

export default function LetterGenerator() {
  const [form, setForm] = useState({
    letter_type: 'condonation',
    student_name: 'Aarav Reddy',
    roll_number: '2510080040',
    branch: 'B.Tech. AI & DS (Y25)',
    semester: 'III Semester',
    course_info: '25AI2102 Data Structures & Algorithms',
    attendance_pct: '78%',
    cgpa: '8.45',
    desired_branch: 'B.Tech. CSE',
    reason: 'Hospitalization for viral fever (doctor certificate enclosed)',
  });
  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.generateLetter(form);
      setOutput(res);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KANORA_${form.letter_type}_letter.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-green-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <Mail className="w-6 h-6 text-charcoal" />
          Academic Letter Generator
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Generate formal KLH/KLEF letters addressed to the exact authority with matching Y25 regulation citations built in.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleGenerate} className="lg:col-span-5 editorial-card bg-cream-soft p-5 space-y-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">Letter Type</span>
            <select
              value={form.letter_type}
              onChange={(e) => setField('letter_type', e.target.value)}
              className="w-full px-3 py-2 rounded-xl editorial-input text-sm font-semibold"
            >
              {LETTER_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-bold text-ink">Student Name</span>
              <input value={form.student_name} onChange={(e) => setField('student_name', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-ink">Roll Number</span>
              <input value={form.roll_number} onChange={(e) => setField('roll_number', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs font-mono" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-ink">Branch</span>
              <input value={form.branch} onChange={(e) => setField('branch', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-ink">Semester</span>
              <input value={form.semester} onChange={(e) => setField('semester', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-ink">Attendance %</span>
              <input value={form.attendance_pct} onChange={(e) => setField('attendance_pct', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs font-mono" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-ink">CGPA</span>
              <input value={form.cgpa} onChange={(e) => setField('cgpa', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs font-mono" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">Course(s) / Info</span>
            <input value={form.course_info} onChange={(e) => setField('course_info', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
          </label>
          {form.letter_type === 'branch_transfer' && (
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">Desired Branch</span>
              <input value={form.desired_branch} onChange={(e) => setField('desired_branch', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
            </label>
          )}
          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">Reason / Supporting Details</span>
            <textarea rows={3} value={form.reason} onChange={(e) => setField('reason', e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input text-xs" />
          </label>

          <button type="submit" disabled={loading} className="w-full editorial-pill py-3 bg-orange hover:bg-orange-hover text-cream-soft font-bold text-sm">
            {loading ? 'Drafting Letter…' : 'Generate Formal Letter'}
          </button>
        </form>

        <div className="lg:col-span-7 editorial-card bg-white p-5 sm:p-6 flex flex-col justify-between min-h-[420px]">
          {output ? (
            <>
              <pre className="whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-ink flex-1">
                {output.content}
              </pre>
              <div className="flex flex-wrap gap-2 pt-4 mt-4 border-t border-charcoal/15 no-print">
                <button type="button" onClick={handleCopy} className="editorial-pill px-4 py-2 bg-yellow-soft text-xs font-bold inline-flex items-center gap-1.5">
                  {copied ? <Check className="w-3.5 h-3.5 text-green" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button type="button" onClick={handleDownload} className="editorial-pill px-4 py-2 bg-green-soft text-xs font-bold inline-flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" /> Download .txt
                </button>
                <button type="button" onClick={() => window.print()} className="editorial-pill px-4 py-2 bg-cream text-xs font-bold inline-flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-muted space-y-2 py-12">
              <Mail className="w-10 h-10 text-green" />
              <p className="text-sm font-semibold text-charcoal">Fill the form and click "Generate Formal Letter"</p>
              <p className="text-xs max-w-sm">Your letter will cite the exact KLH Y25 regulation section and address the right authority automatically.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
