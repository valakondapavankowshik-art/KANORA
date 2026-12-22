import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Hand,
  Download,
  Send,
  BookOpen,
  Sparkles,
  Wifi,
  WifiOff,
  CheckCircle2,
  Captions,
  Shield,
  BarChart2,
  Upload,
} from 'lucide-react';
import KanoraOrb from '../components/KanoraOrb';
import { api } from '../api/client';

/**
 * Problem 4 Expected-Outcome Live AI Professor Player + Course Q&A + Eval + Role Auth
 * Shows all 10 required parts:
 * 1. Generated KLH slide  2. Highlighted bullet  3. Animated AI robot guide
 * 4. Live captions  5. Player controls (back/play/pause/next/speed)  6. Raise hand
 * 7. Lesson outline  8. Ask the tutor + Resume  9. Download .pptx  10. Online/Offline badge
 */
export default function LiveProfessor({ onOpenWhiteboard }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('sdp21-maths-reasoning');
  const [topic, setTopic] = useState('Quadratic Equations');
  const [level, setLevel] = useState('beginner');
  const [durationMin, setDurationMin] = useState(5);
  const [offlineMode, setOfflineMode] = useState(false);

  const [deck, setDeck] = useState(null);
  const [building, setBuilding] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [bulletIdx, setBulletIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [showCaptions, setShowCaptions] = useState(true);
  const [captionText, setCaptionText] = useState('');

  // Raise Hand & Course Q&A
  const [handRaised, setHandRaised] = useState(false);
  const [qaInput, setQaInput] = useState('');
  const [qaResult, setQaResult] = useState(null);
  const [qaLoading, setQaLoading] = useState(false);

  // Eval (Hit Rate@5 & MRR)
  const [evalRes, setEvalRes] = useState(null);
  const [evalLoading, setEvalLoading] = useState(false);

  // Role Auth (Student / Faculty / Admin)
  const [auth, setAuth] = useState(null);
  const [authStatus, setAuthStatus] = useState('');
  const [traces, setTraces] = useState([]);

  const playingRef = useRef(false);
  playingRef.current = playing;

  useEffect(() => {
    api.tutorCourses().then((d) => {
      setCourses(d.courses || []);
      setOfflineMode(Boolean(d.offline_mode));
    }).catch(() => {});
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const activeCourse = courses.find((c) => c.id === courseId);

  useEffect(() => {
    if (activeCourse?.topics?.length) {
      setTopic(activeCourse.topics[0]);
    }
  }, [courseId]);

  const handleBuildDeck = async () => {
    setBuilding(true);
    setPlaying(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    try {
      const env = await api.tutorTeach(courseId, topic, level, durationMin);
      setDeck(env.result);
      setSlideIdx(0);
      setBulletIdx(0);
      setHandRaised(false);
      setCaptionText(env.result?.slides?.[0]?.bullets?.[0]?.narration || '');
    } finally {
      setBuilding(false);
    }
  };

  const speakBullet = (sIdx, bIdx, currentDeck = deck) => {
    if (!currentDeck) return;
    const sl = currentDeck.slides[sIdx];
    const b = sl?.bullets?.[bIdx];
    if (!b) return;
    setSlideIdx(sIdx);
    setBulletIdx(bIdx);
    setCaptionText(b.narration);

    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(b.narration);
    u.lang = 'en-IN';
    u.rate = speed;
    u.onend = () => {
      if (!playingRef.current) return;
      if (bIdx + 1 < sl.bullets.length) {
        speakBullet(sIdx, bIdx + 1, currentDeck);
      } else if (sIdx + 1 < currentDeck.slides.length) {
        speakBullet(sIdx + 1, 0, currentDeck);
      } else {
        setPlaying(false);
      }
    };
    window.speechSynthesis.speak(u);
  };

  const togglePlay = () => {
    if (!deck) return;
    if (playing) {
      setPlaying(false);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } else {
      setHandRaised(false);
      setPlaying(true);
      speakBullet(slideIdx, bulletIdx);
    }
  };

  const handleRaiseHand = () => {
    setPlaying(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setHandRaised(true);
  };

  const handleAskTutor = async (e) => {
    e.preventDefault();
    if (!qaInput.trim()) return;
    setQaLoading(true);
    try {
      const env = await api.tutorQa(courseId, qaInput.trim());
      setQaResult(env);
      if ('speechSynthesis' in window && env.result?.answer) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(env.result.answer.replace(/\*\*/g, ''));
        u.lang = 'en-IN';
        u.rate = speed;
        window.speechSynthesis.speak(u);
      }
    } finally {
      setQaLoading(false);
    }
  };

  const handleResume = () => {
    setHandRaised(false);
    setPlaying(true);
    speakBullet(slideIdx, bulletIdx);
  };

  const handleDemoLogin = async (email, password) => {
    try {
      const res = await api.tutorLogin(email, password);
      setAuth(res);
      setAuthStatus(`Signed in as ${res.name} (${res.role.toUpperCase()})`);
    } catch (err) {
      setAuthStatus(err.message);
    }
  };

  const currentSlide = deck?.slides?.[slideIdx] || null;

  return (
    <div className="space-y-4">
      {/* Top Controls Bar (#10 Online/Offline badge + Course + Topic + Level) */}
      <div className="editorial-card bg-cream-soft p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={courseId}
            onChange={(e) => { setCourseId(e.target.value); setDeck(null); setQaResult(null); setEvalRes(null); }}
            className="px-3 py-2 rounded-xl editorial-input text-xs font-bold"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>SDP #{c.sdp_no} · {c.title}</option>
            ))}
          </select>

          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="px-3 py-2 rounded-xl editorial-input text-xs font-bold"
          >
            {(activeCourse?.topics || ['General']).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select value={level} onChange={(e) => setLevel(e.target.value)} className="px-3 py-2 rounded-xl editorial-input text-xs font-bold">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="exam">Exam</option>
          </select>

          <select value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} className="px-2.5 py-2 rounded-xl editorial-input text-xs font-bold">
            <option value={5}>5 min</option>
            <option value={10}>10 min</option>
          </select>

          <button
            type="button"
            onClick={handleBuildDeck}
            disabled={building}
            className="editorial-pill px-4 py-2 bg-orange text-cream-soft text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" /> {building ? 'Building Deck…' : 'Teach Topic'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border border-charcoal text-[11px] font-bold ${offlineMode ? 'bg-yellow-soft' : 'bg-green-soft'}`}>
            {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            {offlineMode ? 'OFFLINE' : 'ONLINE'}
          </span>
          {onOpenWhiteboard && (
            <button type="button" onClick={onOpenWhiteboard} className="editorial-pill px-3 py-1 bg-lavender-soft text-xs font-bold">
              Whiteboard
            </button>
          )}
        </div>
      </div>

      {/* Main 10-Part Expected Outcome Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left/Center: Slide Player + Robot Tutor + Captions + Controls */}
        <div className="lg:col-span-8 space-y-3">
          <div className="editorial-card bg-white p-4 sm:p-5 space-y-3">
            {currentSlide ? (
              <>
                {/* 1. Generated KLH Slide */}
                <div className="rounded-2xl border-[1.5px] border-charcoal overflow-hidden bg-cream">
                  <div className="bg-[#1E2952] text-white px-4 py-3 flex items-center justify-between gap-2">
                    <div className="font-display font-bold text-base sm:text-lg truncate">
                      {currentSlide.n}. {currentSlide.title}
                    </div>
                    <span className="px-2.5 py-0.5 rounded bg-[#7A1C24] text-white font-bold text-xs shrink-0">
                      KLH
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center min-h-[220px]">
                    {/* 2. Highlighted bullet */}
                    <div className="sm:col-span-8 space-y-2.5">
                      {currentSlide.bullets.map((b, bi) => {
                        const active = bi === bulletIdx;
                        return (
                          <button
                            key={bi}
                            type="button"
                            onClick={() => speakBullet(slideIdx, bi)}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs sm:text-sm ${
                              active
                                ? 'bg-yellow-soft border-[1.5px] border-charcoal font-bold shadow-pill'
                                : 'bg-white/70 border-charcoal/15 text-ink hover:bg-cream-soft'
                            }`}
                          >
                            • {b.text}
                          </button>
                        );
                      })}
                    </div>

                    {/* 3. Animated AI Robot Guide */}
                    <div className="sm:col-span-4 flex flex-col items-center justify-center">
                      <KanoraOrb
                        size="sm"
                        state={handRaised ? 'listening' : playing ? 'speaking' : 'idle'}
                        onClick={togglePlay}
                      />
                    </div>
                  </div>

                  <div className="px-4 py-2 bg-cream-deep/60 border-t border-charcoal/15 flex flex-wrap justify-between text-[11px] font-mono text-[#7A1C24]">
                    <span>{deck.course_title} · {currentSlide.bullets[bulletIdx]?.source?.file} p.{currentSlide.bullets[bulletIdx]?.source?.page}</span>
                    <span>Slide {slideIdx + 1} / {deck.slides.length}</span>
                  </div>
                </div>

                {/* 4. Live Captions */}
                {showCaptions && captionText && (
                  <div className="p-3 rounded-2xl bg-charcoal text-cream-soft text-xs sm:text-sm text-center font-medium">
                    "{captionText}"
                  </div>
                )}

                {/* 5, 6, 9: Player Controls + Raise Hand + Download .pptx */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => slideIdx > 0 && speakBullet(slideIdx - 1, 0)}
                      disabled={slideIdx === 0}
                      className="p-2 rounded-full border border-charcoal bg-cream disabled:opacity-30"
                      title="Previous slide"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="editorial-pill px-4 py-2 bg-orange text-cream-soft text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {playing ? 'Pause' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => slideIdx + 1 < deck.slides.length && speakBullet(slideIdx + 1, 0)}
                      disabled={slideIdx + 1 >= deck.slides.length}
                      className="p-2 rounded-full border border-charcoal bg-cream disabled:opacity-30"
                      title="Next slide"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => speakBullet(slideIdx, 0)}
                      className="p-2 rounded-full border border-charcoal bg-cream"
                      title="Replay slide"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <select
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-full border border-charcoal bg-cream text-xs font-mono font-bold"
                    >
                      <option value={0.75}>0.75x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.25}>1.25x</option>
                      <option value={1.5}>1.5x</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowCaptions((c) => !c)}
                      className={`p-2 rounded-full border border-charcoal ${showCaptions ? 'bg-yellow-soft' : 'bg-cream'}`}
                      title="Toggle captions"
                    >
                      <Captions className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRaiseHand}
                      className="editorial-pill px-4 py-2 bg-lavender text-cream-soft text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Hand className="w-4 h-4" /> Raise Hand
                    </button>
                    <a
                      href={api.tutorMediaUrl(deck.pptx_url)}
                      className="editorial-pill px-4 py-2 bg-green-soft text-charcoal text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Download .pptx
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-16 text-center space-y-3">
                <KanoraOrb size="sm" state="idle" />
                <div className="font-display font-bold text-lg text-charcoal">
                  Select a course & topic, then click "Teach Topic"
                </div>
                <p className="text-xs text-muted max-w-md mx-auto">
                  Generates a 7-slide KLH-branded PowerPoint deck grounded in the course's sources with live narration, bullet highlighting, and Raise Hand Q&A.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: 7. Lesson Outline + 8. Ask the Tutor + Resume */}
        <div className="lg:col-span-4 space-y-3">
          {deck && (
            <div className="editorial-card bg-cream-soft p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Lesson Outline</div>
              <div className="space-y-1">
                {deck.slides.map((sl, i) => (
                  <button
                    key={sl.n}
                    type="button"
                    onClick={() => speakBullet(i, 0)}
                    className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
                      i === slideIdx ? 'bg-orange text-cream-soft font-bold' : i < slideIdx ? 'bg-green-soft/60 text-charcoal' : 'bg-white text-ink'
                    }`}
                  >
                    <span className="truncate">{sl.n}. {sl.title}</span>
                    {i === slideIdx ? <span className="text-[10px] font-mono">NOW</span> : i < slideIdx ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : null}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 8. Ask the Tutor (Course Q&A) */}
          <div className="editorial-card bg-cream-soft p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-sm text-charcoal">
                {handRaised ? 'Hand Raised — Ask Tutor' : 'Ask Course Tutor (RAG)'}
              </div>
              {handRaised && deck && (
                <button type="button" onClick={handleResume} className="px-2.5 py-1 rounded-full bg-green-soft border border-charcoal text-[11px] font-bold">
                  Resume Lesson
                </button>
              )}
            </div>

            <form onSubmit={handleAskTutor} className="flex gap-1.5">
              <input
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder="Ask a question from this course…"
                className="flex-1 px-3 py-2 rounded-full editorial-input text-xs min-w-0"
              />
              <button type="submit" disabled={qaLoading || !qaInput.trim()} className="px-3.5 py-2 rounded-full bg-charcoal text-cream-soft text-xs font-bold">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {qaResult && (
              <div className="p-3 rounded-2xl bg-white border border-charcoal text-xs space-y-2">
                <p className="whitespace-pre-line text-ink leading-relaxed">{qaResult.result?.answer}</p>
                {qaResult.sources?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {qaResult.sources.slice(0, 3).map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-full bg-lavender-soft border border-charcoal text-[10px] font-bold">
                        <BookOpen className="w-3 h-3 inline mr-1" />{s.file} p.{s.page}
                      </span>
                    ))}
                  </div>
                )}
                {qaResult.notice && <div className="text-[10px] text-muted italic">{qaResult.notice}</div>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RAG Evaluation (Hit Rate@5 & MRR) + Role Auth & Admin Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="editorial-card bg-cream-soft p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display font-bold text-sm text-charcoal flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4 text-orange" /> Course RAG Eval (Hit Rate@5 & MRR)
            </div>
            <button
              type="button"
              onClick={async () => {
                setEvalLoading(true);
                try { setEvalRes(await api.tutorEval(courseId)); } finally { setEvalLoading(false); }
              }}
              className="editorial-pill px-3 py-1.5 bg-yellow-soft text-xs font-bold"
            >
              {evalLoading ? 'Evaluating…' : 'Run Eval'}
            </button>
          </div>
          {evalRes && (
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-xl bg-white border border-charcoal"><div className="font-display font-extrabold text-xl">{evalRes.hits_at_5}/{evalRes.total}</div><div>Hits@5</div></div>
              <div className="p-2.5 rounded-xl bg-green-soft border border-charcoal"><div className="font-display font-extrabold text-xl">{(evalRes.hit_rate_at_5 * 100).toFixed(0)}%</div><div>Hit Rate@5</div></div>
              <div className="p-2.5 rounded-xl bg-lavender-soft border border-charcoal"><div className="font-display font-extrabold text-xl">{evalRes.mrr}</div><div>MRR</div></div>
            </div>
          )}
        </div>

        <div className="editorial-card bg-cream-soft p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display font-bold text-sm text-charcoal flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-lavender" /> Demo JWT Role Auth & Admin
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => handleDemoLogin('student@klh.edu.in', 'student123')} className="px-2.5 py-1 rounded-full bg-white border border-charcoal text-[10px] font-bold">Student</button>
              <button type="button" onClick={() => handleDemoLogin('faculty@klh.edu.in', 'faculty123')} className="px-2.5 py-1 rounded-full bg-yellow-soft border border-charcoal text-[10px] font-bold">Faculty</button>
              <button type="button" onClick={() => handleDemoLogin('admin@klh.edu.in', 'admin123')} className="px-2.5 py-1 rounded-full bg-orange text-cream-soft border border-charcoal text-[10px] font-bold">Admin</button>
            </div>
          </div>
          {authStatus && <div className="text-xs font-bold text-charcoal">{authStatus}</div>}
          {auth?.role === 'admin' && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  const res = await api.tutorKillSwitch(!offlineMode, auth.access_token);
                  setOfflineMode(res.offline_mode);
                }}
                className="editorial-pill px-3 py-1 bg-yellow-soft text-[11px] font-bold"
              >
                {offlineMode ? 'Disable Offline Kill Switch' : 'Trigger Offline Kill Switch'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await api.tutorTraces(auth.access_token);
                  setTraces(res.traces || []);
                }}
                className="editorial-pill px-3 py-1 bg-white text-[11px] font-bold"
              >
                View Last 50 Traces ({traces.length})
              </button>
              <label className="editorial-pill px-3 py-1 bg-green-soft text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3 h-3" /> Upload Surprise Pack (.zip)
                <input
                  type="file"
                  accept=".zip"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const up = await api.tutorUploadPack(f, auth.access_token);
                    setAuthStatus(`Loaded surprise course: ${up.title} (${up.chunks} chunks)`);
                    const list = await api.tutorCourses();
                    setCourses(list.courses || []);
                  }}
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
