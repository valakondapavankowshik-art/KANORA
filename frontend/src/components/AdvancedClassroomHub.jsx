import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Sliders,
  Network,
  Radio,
  Trophy,
  Users,
  Package,
  Volume2,
  CheckCircle2,
  XCircle,
  Send,
  Download,
} from 'lucide-react';
import { api } from '../api/client';
import ThreeDMathsLab from './ThreeDMathsLab';

export default function AdvancedClassroomHub() {
  const [sub, setSub] = useState('lab'); // lab | scan | quiz | podcast | room | kit
  const [courseId, setCourseId] = useState('sdp21-maths-reasoning');

  // Interactive 2D/3D Maths Lab state
  const [a, setA] = useState(1);
  const [b, setB] = useState(-2);
  const [c, setC] = useState(-3);
  const [xProbe, setXProbe] = useState(2);

  // Camera & Handwritten Mistake Detector
  const [hwQuestion, setHwQuestion] = useState('3x + 7 = 22');
  const [hwSteps, setHwSteps] = useState('3x + 7 = 22\n3x = 15\nx = 6');
  const [hwFile, setHwFile] = useState(null);
  const [hwRes, setHwRes] = useState(null);
  const [hwErr, setHwErr] = useState('');

  // Adaptive Quiz & Knowledge Map
  const [quizRes, setQuizRes] = useState(null);
  const [quizAns, setQuizAns] = useState({});
  const [progress, setProgress] = useState(null);

  // Podcast
  const [podTopic, setPodTopic] = useState('Quadratic Equations');
  const [podRes, setPodRes] = useState(null);

  // Group Study WebSocket Room
  const [roomCode, setRoomCode] = useState('KLH21');
  const [wsConnected, setWsConnected] = useState(false);
  const [roomMsgs, setRoomMsgs] = useState([]);
  const [roomInput, setRoomInput] = useState('');
  const wsRef = useRef(null);

  useEffect(() => {
    fetch(`/api/tutor/progress/${courseId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setProgress)
      .catch(() => {});
  }, [courseId]);

  useEffect(() => () => wsRef.current?.close(), []);

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-IN';
    window.speechSynthesis.speak(u);
  };

  // Maths Lab SVG points
  const pts = [];
  for (let px = -5; px <= 5; px += 0.25) {
    const py = a * px * px + b * px + c;
    const sx = 180 + px * 32;
    const sy = 130 - py * 12;
    if (sy >= -20 && sy <= 280) pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
  }
  const yAtProbe = a * xProbe * xProbe + b * xProbe + c;
  const slopeAtProbe = 2 * a * xProbe + b;

  const handleCheckHandwriting = async (e) => {
    e.preventDefault();
    setHwErr('');
    setHwRes(null);
    const fd = new FormData();
    fd.append('course_id', courseId);
    fd.append('question', hwQuestion);
    fd.append('steps_text', hwSteps);
    if (hwFile) fd.append('image', hwFile);
    try {
      const r = await fetch('/api/tutor/vision/check-handwriting', { method: 'POST', body: fd });
      const data = await r.json();
      if (!r.ok) throw new Error(data.detail || 'Evaluation failed');
      setHwRes(data.result);
    } catch (err) {
      setHwErr(err.message);
    }
  };

  const connectRoom = () => {
    wsRef.current?.close();
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/api/tutor/ws/room/${roomCode}`);
    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        setRoomMsgs((prev) => [...prev.slice(-30), msg]);
      } catch {
        // ignore
      }
    };
    wsRef.current = ws;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'lab', label: 'Maths Lab', icon: Sliders },
            { id: 'scan', label: 'Scan & Solve', icon: Camera },
            { id: 'quiz', label: 'Quiz & Map', icon: Network },
            { id: 'podcast', label: 'Study Podcast', icon: Radio },
            { id: 'room', label: 'Group Study', icon: Users },
            { id: 'kit', label: 'Study Kit (.zip)', icon: Package },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSub(t.id)}
                className={`editorial-pill px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 ${
                  sub === t.id ? 'bg-charcoal text-cream-soft' : 'bg-white text-charcoal hover:bg-yellow-soft'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="px-3 py-1.5 rounded-xl editorial-input text-xs font-bold">
          <option value="sdp21-maths-reasoning">SDP 21 · Maths</option>
          <option value="sdp41-sql-coach">SDP 41 · SQL</option>
          <option value="sdp49-public-speaking">SDP 49 · Speaking</option>
        </select>
      </div>

      {/* 1. Interactive Maths Lab */}
      {sub === 'lab' && (
        <div className="editorial-card bg-cream-soft p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-display font-bold text-lg text-charcoal">
              Interactive Function & Derivative Explorer
            </h3>
            <p className="font-mono text-sm font-bold text-orange">
              f(x) = {a}x² + ({b})x + ({c})
            </p>
            {[
              { label: 'a (curvature)', val: a, set: setA, min: -3, max: 3, step: 0.5 },
              { label: 'b (linear tilt)', val: b, set: setB, min: -6, max: 6, step: 1 },
              { label: 'c (y-intercept)', val: c, set: setC, min: -6, max: 6, step: 1 },
              { label: 'x probe', val: xProbe, set: setXProbe, min: -4, max: 4, step: 0.5 },
            ].map((sl) => (
              <label key={sl.label} className="block text-xs font-bold">
                <div className="flex justify-between">
                  <span>{sl.label}</span>
                  <span className="font-mono">{sl.val}</span>
                </div>
                <input type="range" min={sl.min} max={sl.max} step={sl.step} value={sl.val} onChange={(e) => sl.set(Number(e.target.value))} className="w-full accent-orange" />
              </label>
            ))}
            <div className="p-3 rounded-2xl bg-white border border-charcoal font-mono text-xs space-y-1">
              <div>f({xProbe}) = <strong>{yAtProbe.toFixed(2)}</strong></div>
              <div>Slope f'({xProbe}) = <strong>{slopeAtProbe.toFixed(2)}</strong></div>
              <div>Vertex x = <strong>{a !== 0 ? (-b / (2 * a)).toFixed(2) : 'N/A'}</strong></div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border-[1.5px] border-charcoal p-3">
            <svg viewBox="0 0 360 260" className="w-full h-auto">
              <line x1="0" y1="130" x2="360" y2="130" stroke="#DDD" strokeWidth="1.5" />
              <line x1="180" y1="0" x2="180" y2="260" stroke="#DDD" strokeWidth="1.5" />
              {pts.length > 1 && <polyline fill="none" stroke="#FF6330" strokeWidth="3" points={pts.join(' ')} />}
              <circle cx={180 + xProbe * 32} cy={130 - yAtProbe * 12} r="5.5" fill="#9875C9" stroke="#202020" strokeWidth="1.8" />
            </svg>
          </div>
          <div className="lg:col-span-12">
            <ThreeDMathsLab />
          </div>
        </div>
      )}

      {/* 2. Handwritten Mistake Detector & Camera Maths */}
      {sub === 'scan' && (
        <form onSubmit={handleCheckHandwriting} className="editorial-card bg-cream-soft p-5 space-y-4">
          <h3 className="font-display font-bold text-lg text-charcoal">
            Handwritten Mistake Detector & Camera Maths Assistant
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-bold">Original Question</span>
              <input value={hwQuestion} onChange={(e) => setHwQuestion(e.target.value)} className="w-full px-3 py-2 rounded-xl editorial-input font-mono text-xs" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold">Upload / Capture Photo (optional)</span>
              <input type="file" accept="image/*" capture="environment" onChange={(e) => setHwFile(e.target.files?.[0] || null)} className="w-full text-xs" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold">Working Steps (one per line — OCR extracts or edit manually)</span>
            <textarea rows={4} value={hwSteps} onChange={(e) => setHwSteps(e.target.value)} className="w-full p-3 rounded-2xl editorial-input font-mono text-xs" />
          </label>
          <button type="submit" className="editorial-pill px-5 py-2.5 bg-orange text-cream-soft text-xs font-bold">
            Check Working Steps
          </button>
          {hwErr && <div className="p-3 rounded-xl bg-blush-soft border border-charcoal text-xs font-bold">{hwErr}</div>}
          {hwRes && (
            <div className="p-4 rounded-2xl bg-white border border-charcoal space-y-2.5 text-xs">
              <div className="font-bold text-sm">Score: {hwRes.score} / 10 — {hwRes.feedback}</div>
              {hwRes.steps.map((s) => (
                <div key={s.step} className={`p-2.5 rounded-xl border border-charcoal flex items-center justify-between gap-2 ${s.correct ? 'bg-green-soft' : 'bg-blush-soft'}`}>
                  <span className="font-mono font-bold">Step {s.step}: {s.text}</span>
                  <span>{s.note}</span>
                </div>
              ))}
            </div>
          )}
        </form>
      )}

      {/* 3. Adaptive Quiz & Knowledge Map */}
      {sub === 'quiz' && (
        <div className="editorial-card bg-cream-soft p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-charcoal">
              Adaptive Course Quiz & Knowledge Map
            </h3>
            <button
              type="button"
              onClick={async () => {
                setQuizAns({});
                const r = await fetch('/api/tutor/quiz', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ course_id: courseId, difficulty: 'beginner', count: 5 }),
                });
                setQuizRes((await r.json()).result);
              }}
              className="editorial-pill px-4 py-2 bg-orange text-cream-soft text-xs font-bold"
            >
              Generate 5 Grounded MCQs
            </button>
          </div>

          {progress && (
            <div className="p-3 rounded-2xl bg-white border border-charcoal text-xs flex flex-wrap gap-3">
              <span><strong>Completed:</strong> {progress.lessons_completed}</span>
              <span><strong>Next Steps:</strong> {progress.next_steps?.join(' | ')}</span>
            </div>
          )}

          {quizRes?.questions?.map((q) => (
            <div key={q.id} className="p-3.5 rounded-2xl bg-white border border-charcoal space-y-2 text-xs">
              <div className="font-bold">{q.question}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {q.options.map((opt) => {
                  const picked = quizAns[q.id];
                  const cls = !picked ? 'bg-cream' : opt === q.correct ? 'bg-green-soft font-bold' : picked === opt ? 'bg-blush-soft' : 'bg-cream';
                  return (
                    <button key={opt} type="button" onClick={() => setQuizAns((p) => ({ ...p, [q.id]: opt }))} className={`p-2 rounded-xl border border-charcoal text-left ${cls}`}>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. AI Study Podcast */}
      {sub === 'podcast' && (
        <div className="editorial-card bg-cream-soft p-5 space-y-4">
          <h3 className="font-display font-bold text-lg text-charcoal">AI Study Podcast (2-Speaker Dialogue)</h3>
          <div className="flex gap-2">
            <input value={podTopic} onChange={(e) => setPodTopic(e.target.value)} className="flex-1 px-3 py-2 rounded-xl editorial-input text-xs" placeholder="Topic..." />
            <button
              type="button"
              onClick={async () => {
                const r = await fetch('/api/tutor/podcast', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ course_id: courseId, topic: podTopic, duration_min: 3 }),
                });
                setPodRes((await r.json()).result);
              }}
              className="editorial-pill px-4 py-2 bg-lavender text-cream-soft text-xs font-bold"
            >
              Generate Podcast
            </button>
          </div>
          {podRes && (
            <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => speak(podRes.dialogue.map((d) => `${d.speaker} says: ${d.text}`).join('. '))} className="editorial-pill px-3 py-1.5 bg-yellow-soft text-xs font-bold inline-flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" /> Play Podcast Audio
              </button>
              <a href={`/api/tutor/podcast/audio?course_id=${courseId}&topic=${encodeURIComponent(podTopic)}`} className="editorial-pill px-3 py-1.5 bg-green-soft text-xs font-bold inline-flex items-center gap-1">
                <Download className="w-3.5 h-3.5" /> Download .wav
              </a>
            </div>
              {podRes.dialogue.map((d, i) => (
                <div key={i} className={`p-3 rounded-2xl border border-charcoal text-xs ${d.speaker === 'Professor' ? 'bg-white' : 'bg-lavender-soft'}`}>
                  <strong>{d.speaker}:</strong> {d.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. Group Study Room (WebSocket) */}
      {sub === 'room' && (
        <div className="editorial-card bg-cream-soft p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-charcoal">Group Study Room (Live WebSocket)</h3>
            <div className="flex items-center gap-2">
              <input value={roomCode} onChange={(e) => setRoomCode(e.target.value)} className="w-24 px-2.5 py-1.5 rounded-xl editorial-input font-mono text-xs" />
              <button type="button" onClick={connectRoom} className="editorial-pill px-3.5 py-1.5 bg-green-soft text-xs font-bold">
                {wsConnected ? 'Connected' : 'Join Room'}
              </button>
            </div>
          </div>
          <div className="h-44 overflow-y-auto p-3 rounded-2xl bg-white border border-charcoal space-y-1.5 text-xs">
            {roomMsgs.length === 0 && <div className="text-muted">Join room {roomCode} to chat in real time with teammates.</div>}
            {roomMsgs.map((m, i) => <div key={i}><strong>{m.sender || 'System'}:</strong> {m.text}</div>)}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!roomInput.trim() || !wsConnected) return;
              wsRef.current.send(JSON.stringify({ sender: 'Team 21', text: roomInput.trim() }));
              setRoomInput('');
            }}
            className="flex gap-2"
          >
            <input value={roomInput} onChange={(e) => setRoomInput(e.target.value)} placeholder="Message room…" className="flex-1 px-3 py-2 rounded-full editorial-input text-xs" />
            <button type="submit" disabled={!wsConnected} className="px-4 py-2 rounded-full bg-orange text-cream-soft text-xs font-bold disabled:opacity-40"><Send className="w-3.5 h-3.5" /></button>
          </form>
        </div>
      )}

      {/* 6. One-Click Study Kit (.zip) */}
      {sub === 'kit' && (
        <div className="editorial-card bg-yellow-soft p-6 space-y-3 text-center">
          <Package className="w-10 h-10 text-orange mx-auto" />
          <h3 className="font-display font-bold text-xl text-charcoal">One-Click Study Kit (.zip)</h3>
          <p className="text-xs text-ink max-w-md mx-auto">
            Downloads a complete ZIP bundle containing the KLH `.pptx` lesson, PDF study notes, Markdown summary, and structured deck JSON for <strong>{courseId}</strong>.
          </p>
          <a href={`/api/tutor/study-kit/${courseId}`} className="inline-flex items-center gap-2 editorial-pill px-6 py-3 bg-charcoal text-cream-soft text-xs font-bold">
            <Download className="w-4 h-4" /> Download Study Kit (.zip)
          </a>
        </div>
      )}
    </div>
  );
}
