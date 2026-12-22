import React, { useEffect, useRef, useState } from 'react';
import {
  GraduationCap,
  Calculator,
  Database,
  Mic,
  MicOff,
  Play,
  Volume2,
  CheckCircle2,
  XCircle,
  Lightbulb,
  AlertTriangle,
  History,
  Square,
  Sparkles,
  Presentation,
  PenTool,
} from 'lucide-react';
import { api } from '../api/client';
import LiveProfessor from '../components/LiveProfessor';
import AIWhiteboard from '../components/AIWhiteboard';
import AdvancedClassroomHub from '../components/AdvancedClassroomHub';

const PACKS = [
  { id: 'professor', code: 'LIVE', label: 'AI Professor (.pptx)', icon: Presentation, bg: '#FFF3C4' },
  { id: 'whiteboard', code: 'BOARD', label: 'AI Whiteboard', icon: PenTool, bg: '#DCF2E5' },
  { id: 'advanced', code: 'LABS', label: 'Maths Lab / Scan / Kit', icon: Sparkles, bg: '#FCE0E6' },
  { id: 'sdp21', code: 'SDP 21', label: 'Maths Tutor', icon: Calculator, bg: '#FFE3D8' },
  { id: 'sdp41', code: 'SDP 41', label: 'SQL Coach', icon: Database, bg: '#DCEBF8' },
  { id: 'sdp49', code: 'SDP 49', label: 'Speaking Coach', icon: Mic, bg: '#EBE2F8' },
];

export default function AIClassroom() {
  const [pack, setPack] = useState('professor');
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  // SDP 21 — Maths
  const [mathPresets, setMathPresets] = useState([]);
  const [problem, setProblem] = useState('x^2 - 5x + 6 = 0');
  const [studentAns, setStudentAns] = useState('');
  const [mathRes, setMathRes] = useState(null);
  const [mathLoading, setMathLoading] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  // SDP 41 — SQL
  const [sqlSchema, setSqlSchema] = useState([]);
  const [sqlChallenges, setSqlChallenges] = useState([]);
  const [activeChallengeId, setActiveChallengeId] = useState('sql1');
  const [sqlQuery, setSqlQuery] = useState('SELECT name, attendance FROM students WHERE attendance >= 85 ORDER BY attendance DESC;');
  const [sqlRes, setSqlRes] = useState(null);
  const [sqlLoading, setSqlLoading] = useState(false);
  const [showSqlHint, setShowSqlHint] = useState(false);

  // SDP 49 — Public Speaking
  const [speechPrompts, setSpeechPrompts] = useState([]);
  const [activePrompt, setActivePrompt] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [durationSec, setDurationSec] = useState(45);
  const [listening, setListening] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speechRes, setSpeechRes] = useState(null);
  const [speechLoading, setSpeechLoading] = useState(false);
  const [micNote, setMicNote] = useState('');
  const recRef = useRef(null);
  const timerRef = useRef(null);

  const loadMeta = () => {
    api.classroomOverview().then(setOverview).catch(() => {});
    api.classroomHistory().then(setHistory).catch(() => {});
  };

  useEffect(() => {
    loadMeta();
    api.classroomMathPresets().then(setMathPresets).catch(() => {});
    api.classroomSqlSetup().then((d) => {
      setSqlSchema(d.schema || []);
      setSqlChallenges(d.challenges || []);
    }).catch(() => {});
    api.classroomSpeechPrompts().then((p) => {
      setSpeechPrompts(p || []);
      if (p?.length) {
        setActivePrompt(p[0]);
        setDurationSec(p[0].target_sec);
      }
    }).catch(() => {});

    return () => {
      recRef.current?.stop();
      if (timerRef.current) clearInterval(timerRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ''));
    u.lang = 'en-IN';
    window.speechSynthesis.speak(u);
  };

  // --- SDP 21 Handlers ---
  const handleMathSolve = async (e) => {
    e?.preventDefault();
    setErrorMsg('');
    setMathLoading(true);
    setHintsShown(0);
    setShowSolution(true);
    try {
      const res = await api.classroomMathSolve(problem, studentAns);
      setMathRes(res);
      if (res.check) loadMeta();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setMathLoading(false);
    }
  };

  const handleGetHint = async () => {
    setErrorMsg('');
    if (!mathRes || mathRes.problem !== problem) {
      setMathLoading(true);
      try {
        const res = await api.classroomMathSolve(problem, '');
        setMathRes(res);
        setShowSolution(false);
        setHintsShown(1);
      } catch (err) {
        setErrorMsg(err.message);
      } finally {
        setMathLoading(false);
      }
    } else {
      setHintsShown((h) => Math.min((mathRes.hints?.length || 1), h + 1));
    }
  };

  // --- SDP 41 Handlers ---
  const activeChallenge = sqlChallenges.find((c) => c.id === activeChallengeId) || sqlChallenges[0];

  const handleRunSql = async () => {
    setErrorMsg('');
    setSqlLoading(true);
    try {
      const res = await api.classroomSqlRun(sqlQuery, activeChallengeId || null);
      setSqlRes(res);
      if (res.ok && activeChallengeId) loadMeta();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSqlLoading(false);
    }
  };

  // --- SDP 49 Handlers ---
  const startSpeakingMic = async () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('Speech-to-text is unavailable in this browser. Paste or type your speech transcript below to analyze it.');
      return;
    }
    setMicNote('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setMicNote('Microphone permission denied. Paste or type your speech transcript below.');
      return;
    }
    setTranscript('');
    setElapsed(0);
    const startTs = Date.now();
    timerRef.current = setInterval(() => setElapsed(Math.max(1, Math.round((Date.now() - startTs) / 1000))), 500);

    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let full = '';
      for (let i = 0; i < event.results.length; i++) {
        full += event.results[i][0].transcript + ' ';
      }
      setTranscript(full.trim());
    };
    rec.onerror = () => {
      setListening(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setMicNote('Audio capture ended early. You can edit the transcript or analyze what was captured.');
    };
    rec.onend = () => {
      setListening(false);
      if (timerRef.current) clearInterval(timerRef.current);
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const stopSpeakingMic = () => {
    recRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setListening(false);
    if (elapsed >= 3) setDurationSec(elapsed);
  };

  const handleAnalyzeSpeech = async () => {
    setErrorMsg('');
    setSpeechLoading(true);
    try {
      const res = await api.classroomSpeechAnalyze(
        transcript,
        Math.max(3, elapsed > 3 ? elapsed : Number(durationSec) || 30),
        activePrompt?.title || 'Freestyle Practice'
      );
      setSpeechRes(res);
      loadMeta();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSpeechLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-10">
      {/* Header Banner */}
      <div className="editorial-card bg-cream-soft p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-orange text-cream-soft border border-charcoal text-[10.5px] font-bold font-mono">
              TEAM 21
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-yellow-soft border border-charcoal text-[10.5px] font-bold">
              Problem 4 · 3 Course Packs
            </span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-orange" />
            AI Classroom
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Interactive AI tutors powered by real Python math verification, sandboxed SQLite execution, and live Web Speech analytics.
          </p>
        </div>

        {/* Live Team Progress Strip */}
        <div className="flex flex-wrap gap-2">
          {(overview?.packs || []).map((p) => (
            <div key={p.code} className="px-3 py-2 rounded-2xl bg-white border-[1.5px] border-charcoal text-center min-w-[92px]">
              <div className="text-[10px] font-mono font-bold text-orange">{p.code}</div>
              <div className="font-display font-extrabold text-base text-charcoal leading-tight">
                {p.stats.passed} <span className="text-[10px] font-sans font-medium text-muted">passed</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Course Pack Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {PACKS.map((p) => {
          const Icon = p.icon;
          const active = pack === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => { setPack(p.id); setErrorMsg(''); }}
              className={`editorial-card p-4 flex items-center gap-3 text-left transition-all ${
                active ? 'ring-2 ring-charcoal bg-charcoal text-cream-soft' : 'text-charcoal hover:-translate-y-0.5'
              }`}
              style={!active ? { backgroundColor: p.bg } : undefined}
            >
              <div className={`w-11 h-11 rounded-2xl border-[1.5px] border-charcoal flex items-center justify-center shrink-0 ${active ? 'bg-orange text-cream-soft' : 'bg-cream-soft text-charcoal'}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] font-mono font-bold ${active ? 'text-yellow' : 'text-orange'}`}>{p.code}</div>
                <div className="font-display font-bold text-base truncate">{p.label}</div>
              </div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-blush-soft border-[1.5px] border-charcoal text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* ==================== LIVE AI PROFESSOR (MODULE 1 & 2) ==================== */}
      {pack === 'professor' && <LiveProfessor onOpenWhiteboard={() => setPack('whiteboard')} />}

      {/* ==================== INTERACTIVE AI WHITEBOARD ==================== */}
      {pack === 'whiteboard' && <AIWhiteboard initialSteps={mathRes?.steps || []} />}

      {/* ==================== ADVANCED LABS / SCAN / QUIZ / PODCAST / ROOM / KIT ==================== */}
      {pack === 'advanced' && <AdvancedClassroomHub />}

      {/* ==================== SDP 21: MATHS REASONING TUTOR ==================== */}
      {pack === 'sdp21' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div className="editorial-card bg-cream-soft p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Practice Problems</div>
              <div className="space-y-1.5">
                {mathPresets.map((mp) => (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() => {
                      setProblem(mp.problem);
                      setStudentAns('');
                      setMathRes(null);
                      setHintsShown(0);
                      setShowSolution(false);
                    }}
                    className={`w-full text-left p-3 rounded-2xl border-[1.5px] transition-colors ${
                      problem === mp.problem ? 'bg-orange-soft border-charcoal' : 'bg-white border-charcoal/20 hover:border-charcoal'
                    }`}
                  >
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-orange">{mp.title}</span>
                      <span className="font-mono text-muted">{mp.level}</span>
                    </div>
                    <div className="font-mono text-sm font-bold text-charcoal mt-0.5">{mp.problem}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <form onSubmit={handleMathSolve} className="editorial-card bg-cream-soft p-5 space-y-3.5">
              <div className="font-display font-bold text-lg text-charcoal">
                SDP 21 · Step-by-Step Maths Reasoning Tutor
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-ink">Equation or Expression</span>
                <input
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl editorial-input font-mono text-sm"
                  placeholder="e.g. x^2 - 5x + 6 = 0, 3x + 7 = 22, d/dx (4x^2 + 3x), (12+8)*3"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-ink">Your Attempt / Final Answer (optional — gets checked!)</span>
                <input
                  value={studentAns}
                  onChange={(e) => setStudentAns(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl editorial-input font-mono text-sm"
                  placeholder="e.g. x = 2 or x = 3"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={mathLoading} className="editorial-pill px-5 py-2.5 bg-orange text-cream-soft text-xs font-bold inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> {mathLoading ? 'Solving…' : 'Check & Show Steps'}
                </button>
                <button type="button" onClick={handleGetHint} className="editorial-pill px-4 py-2.5 bg-yellow-soft text-charcoal text-xs font-bold inline-flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" /> Socratic Hint
                </button>
              </div>
            </form>

            {mathRes && (
              <div className="editorial-card bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-lavender-soft border border-charcoal text-xs font-bold">
                    {mathRes.topic}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(mathRes.steps.map((s) => `Step ${s.step}: ${s.title}. ${s.detail}`).join('. ') + `. Final answer: ${mathRes.final_answer}`)}
                    className="editorial-pill px-3 py-1 bg-cream text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Read Steps
                  </button>
                </div>

                {mathRes.check && (
                  <div className={`p-3.5 rounded-2xl border-[1.5px] border-charcoal flex items-center gap-2 text-xs font-bold ${mathRes.check.correct ? 'bg-green-soft' : 'bg-blush-soft'}`}>
                    {mathRes.check.correct ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
                    <span>{mathRes.check.feedback}</span>
                  </div>
                )}

                {hintsShown > 0 && (
                  <div className="p-3.5 rounded-2xl bg-yellow-soft border border-charcoal space-y-1.5 text-xs">
                    {mathRes.hints.slice(0, hintsShown).map((h, i) => (
                      <div key={i} className="font-semibold"><strong>Hint {i + 1}:</strong> {h}</div>
                    ))}
                  </div>
                )}

                {showSolution && (
                  <div className="space-y-2.5">
                    {mathRes.steps.map((s) => (
                      <div key={s.step} className="p-3 rounded-2xl bg-cream-soft border border-charcoal/20 text-xs">
                        <div className="font-bold text-orange">Step {s.step}: {s.title}</div>
                        <div className="font-mono text-ink mt-1">{s.detail}</div>
                      </div>
                    ))}
                    <div className="p-4 rounded-2xl bg-green-soft border-[1.5px] border-charcoal">
                      <div className="text-[10px] font-bold uppercase text-charcoal/70">Final Answer</div>
                      <div className="font-display font-extrabold text-2xl text-charcoal font-mono">{mathRes.final_answer}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SDP 41: SQL QUERY COACH ==================== */}
      {pack === 'sdp41' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div className="editorial-card bg-cream-soft p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">6 SQL Challenges</div>
              {sqlChallenges.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setActiveChallengeId(ch.id);
                    setSqlRes(null);
                    setShowSqlHint(false);
                  }}
                  className={`w-full text-left p-3 rounded-2xl border-[1.5px] transition-colors ${
                    activeChallengeId === ch.id ? 'bg-sky-soft border-charcoal' : 'bg-white border-charcoal/20 hover:border-charcoal'
                  }`}
                >
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-charcoal">{ch.title}</span>
                    <span className="font-mono text-orange">{ch.level}</span>
                  </div>
                  <p className="text-[11px] text-muted mt-1 leading-snug">{ch.prompt}</p>
                </button>
              ))}
            </div>

            <div className="editorial-card bg-white p-4 space-y-2 max-h-[300px] overflow-y-auto">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Sandbox Database Schema</div>
              {sqlSchema.map((t) => (
                <div key={t.table} className="p-2.5 rounded-xl bg-cream-soft border border-charcoal/15 text-[11px]">
                  <div className="font-mono font-bold text-orange">{t.table}</div>
                  <div className="text-ink font-mono mt-0.5 leading-snug">
                    {t.columns.map((c) => `${c.name} (${c.type})`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="editorial-card bg-cream-soft p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-display font-bold text-lg text-charcoal">
                  {activeChallenge ? activeChallenge.title : 'Freeform SQL Sandbox'}
                </div>
                <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-green-soft border border-charcoal">
                  Read-Only SQLite Sandbox
                </span>
              </div>
              {activeChallenge && <p className="text-xs text-ink font-medium">{activeChallenge.prompt}</p>}

              <textarea
                rows={5}
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                className="w-full p-3 rounded-2xl editorial-input font-mono text-xs sm:text-sm"
                placeholder="Write your SQL SELECT query here…"
              />

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleRunSql} disabled={sqlLoading} className="editorial-pill px-5 py-2.5 bg-orange text-cream-soft text-xs font-bold inline-flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" /> {sqlLoading ? 'Running…' : 'Run & Grade SQL'}
                </button>
                {activeChallenge && (
                  <button type="button" onClick={() => setShowSqlHint((s) => !s)} className="editorial-pill px-4 py-2.5 bg-yellow-soft text-charcoal text-xs font-bold inline-flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" /> {showSqlHint ? 'Hide Hint' : 'Coach Hint'}
                  </button>
                )}
              </div>

              {showSqlHint && activeChallenge && (
                <div className="p-3 rounded-2xl bg-yellow-soft border border-charcoal font-mono text-xs text-charcoal">
                  {activeChallenge.hint}
                </div>
              )}
            </div>

            {sqlRes && (
              <div className="editorial-card bg-white p-5 space-y-3">
                {!sqlRes.ok ? (
                  <div className="p-3.5 rounded-2xl bg-blush-soft border border-charcoal text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1.5"><XCircle className="w-4 h-4" /> SQL Error: {sqlRes.error}</div>
                    {sqlRes.coach_tip && <div className="text-ink"><strong>Coach Tip:</strong> {sqlRes.coach_tip}</div>}
                  </div>
                ) : (
                  <>
                    <div className={`p-3 rounded-2xl border-[1.5px] border-charcoal text-xs font-bold flex items-center gap-2 ${sqlRes.passed ? 'bg-green-soft' : sqlRes.passed === false ? 'bg-yellow-soft' : 'bg-sky-soft'}`}>
                      {sqlRes.passed ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                      <span>{sqlRes.feedback}</span>
                    </div>
                    <div className="overflow-x-auto rounded-2xl border-[1.5px] border-charcoal">
                      <table className="w-full text-xs border-collapse font-mono">
                        <thead>
                          <tr className="bg-charcoal text-cream-soft">
                            {sqlRes.columns.map((c) => <th key={c} className="p-2 text-left border-r border-cream-soft/20 last:border-0">{c}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {sqlRes.rows.map((r, ri) => (
                            <tr key={ri} className={ri % 2 === 0 ? 'bg-cream-soft' : 'bg-white'}>
                              {r.map((val, ci) => <td key={ci} className="p-2 border-t border-r border-charcoal/15 last:border-r-0">{val === null ? 'NULL' : String(val)}</td>)}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SDP 49: PUBLIC SPEAKING COACH ==================== */}
      {pack === 'sdp49' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2.5">
            <div className="editorial-card bg-cream-soft p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Speaking Prompts</div>
              {speechPrompts.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setActivePrompt(sp);
                    setDurationSec(sp.target_sec);
                    setSpeechRes(null);
                  }}
                  className={`w-full text-left p-3 rounded-2xl border-[1.5px] transition-colors ${
                    activePrompt?.id === sp.id ? 'bg-lavender-soft border-charcoal' : 'bg-white border-charcoal/20 hover:border-charcoal'
                  }`}
                >
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-lavender">{sp.category}</span>
                    <span className="font-mono">{sp.target_sec}s</span>
                  </div>
                  <div className="font-bold text-xs text-charcoal mt-0.5">{sp.title}</div>
                  <p className="text-[11px] text-muted mt-1 leading-snug">{sp.prompt}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="editorial-card bg-cream-soft p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-display font-bold text-lg text-charcoal">
                  SDP 49 · {activePrompt?.title || 'Public Speaking Coach'}
                </div>
                <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-white border border-charcoal">
                  {listening ? `Recording: ${elapsed}s` : `Target: ${durationSec}s`}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={listening ? stopSpeakingMic : startSpeakingMic}
                  className={`editorial-pill px-5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 ${
                    listening ? 'bg-charcoal text-cream-soft' : 'bg-orange text-cream-soft'
                  }`}
                >
                  {listening ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {listening ? 'Stop Recording' : 'Start Speaking (Mic)'}
                </button>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white border border-charcoal text-xs font-bold">
                  Duration (s):
                  <input type="number" min="3" max="1800" value={durationSec} onChange={(e) => setDurationSec(e.target.value)} className="w-16 font-mono bg-transparent focus:outline-none text-center" />
                </label>
              </div>

              {micNote && <div className="text-xs font-semibold text-orange">{micNote}</div>}

              <textarea
                rows={5}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                className="w-full p-3.5 rounded-2xl editorial-input text-sm leading-relaxed"
                placeholder="Speak using your mic above — OR paste/type your speech transcript here to get instant WPM, filler word count, structure check, and rubric coaching!"
              />

              <button
                type="button"
                onClick={handleAnalyzeSpeech}
                disabled={speechLoading || transcript.trim().split(/\s+/).length < 3}
                className="editorial-pill px-6 py-2.5 bg-lavender text-cream-soft text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> {speechLoading ? 'Analyzing…' : 'Analyze Speech & Score'}
              </button>
            </div>

            {speechRes && (
              <div className="editorial-card bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-muted">Overall Delivery Score</div>
                    <div className="font-display font-extrabold text-4xl text-charcoal">
                      {speechRes.scores.overall} <span className="text-lg text-muted">/ 100</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(speechRes.spoken_feedback)}
                    className="editorial-pill px-4 py-2 bg-yellow-soft text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> Hear Coach Feedback
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div className="p-3 rounded-2xl bg-sky-soft border border-charcoal">
                    <div className="font-display font-extrabold text-2xl">{speechRes.wpm}</div>
                    <div className="text-[10px] font-bold">WPM · {speechRes.pace_label}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-orange-soft border border-charcoal">
                    <div className="font-display font-extrabold text-2xl">{speechRes.total_fillers}</div>
                    <div className="text-[10px] font-bold">Fillers ({speechRes.filler_pct}%)</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-green-soft border border-charcoal">
                    <div className="font-display font-extrabold text-2xl">{speechRes.unique_vocab_pct}%</div>
                    <div className="text-[10px] font-bold">Vocab Variety</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-lavender-soft border border-charcoal">
                    <div className="font-display font-extrabold text-2xl">{speechRes.scores.structure}</div>
                    <div className="text-[10px] font-bold">Structure Score</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-yellow-soft border border-charcoal space-y-1.5 text-xs">
                  <div className="font-bold text-charcoal">Personalized Coaching Tips</div>
                  {speechRes.tips.map((t, i) => <div key={i}>• {t}</div>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Classroom Progress (SQLite-backed) */}
      {history.length > 0 && (
        <div className="editorial-card bg-cream-soft p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-charcoal flex items-center gap-2">
            <History className="w-4 h-4 text-orange" /> Recent AI Classroom Attempts ({history.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {history.slice(0, 6).map((h) => (
              <div key={h.id} className="p-3 rounded-2xl bg-white border border-charcoal/25 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] font-bold text-orange">{h.pack}</div>
                  <div className="font-bold text-charcoal truncate">{h.title}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full border border-charcoal font-mono font-bold text-[10px] shrink-0 ${h.passed ? 'bg-green-soft' : 'bg-yellow-soft'}`}>
                  {Math.round(h.score)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
