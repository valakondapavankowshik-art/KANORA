import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Square,
  Pause,
  Play,
  Volume2,
  VolumeX,
  RotateCcw,
  Send,
  BookOpen,
  Hand,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import KanoraOrb from '../components/KanoraOrb';
import { api } from '../api/client';

const LANGUAGES = [
  { code: 'en', label: 'English', speech: 'en-IN', altPrefix: 'en', prompt: 'Try: What is the minimum attendance for promotion?' },
  { code: 'te', label: 'తెలుగు (Telugu)', speech: 'te-IN', altPrefix: 'te', prompt: 'అడగండి: కనీస హాజరు శాతం ఎంత?' },
  { code: 'hi', label: 'हिन्दी (Hindi)', speech: 'hi-IN', altPrefix: 'hi', prompt: 'पूछें: परीक्षा के लिए न्यूनतम उपस्थिति कितनी है?' },
];

export default function VoicePage({ onSelectCitation, onLogMessage }) {
  const [language, setLanguage] = useState('en');
  const [voiceState, setVoiceState] = useState('idle'); // idle | listening | thinking | speaking | paused
  const [muted, setMuted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [voices, setVoices] = useState([]);
  const [micDevices, setMicDevices] = useState([]);
  const [micStatus, setMicStatus] = useState('untested'); // untested | granted | denied | unavailable
  const [isSecure, setIsSecure] = useState(true);

  const [transcript, setTranscript] = useState('');
  const [lastAnswer, setLastAnswer] = useState('');
  const [citations, setCitations] = useState([]);
  const [textFallback, setTextFallback] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [playbackEvent, setPlaybackEvent] = useState('');
  const [history, setHistory] = useState([]);

  const recognitionRef = useRef(null);
  const activeTranscriptRef = useRef('');

  useEffect(() => {
    const secureOk = window.isSecureContext || ['localhost', '127.0.0.1'].includes(window.location.hostname);
    setIsSecure(secureOk);

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));

    const hasTts = 'speechSynthesis' in window;
    setTtsSupported(hasTts);

    const loadVoices = () => {
      if (!hasTts) return;
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
    };
    if (hasTts) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devs) => setMicDevices(devs.filter((d) => d.kind === 'audioinput')))
        .catch(() => {});
    }

    return () => {
      recognitionRef.current?.stop();
      if (hasTts) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
  const matchedVoice =
    voices.find((v) => v.lang.toLowerCase() === currentLang.speech.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(currentLang.altPrefix)) ||
    null;

  const verifyMicrophonePermission = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus('unavailable');
      setStatusMsg('Microphone API is unavailable in this browser. Use the text fallback below.');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicStatus('granted');
      const devs = await navigator.mediaDevices.enumerateDevices();
      setMicDevices(devs.filter((d) => d.kind === 'audioinput'));
      return true;
    } catch (err) {
      setMicStatus('denied');
      setStatusMsg(
        err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow mic access in your browser address bar, or use the text fallback.'
          : `Microphone error: ${err.message}`
      );
      return false;
    }
  };

  const speakText = (text) => {
    if (muted) {
      setPlaybackEvent('Muted — audio playback skipped.');
      setVoiceState('idle');
      return;
    }
    if (!ttsSupported) {
      setPlaybackEvent('Speech synthesis unsupported in this browser.');
      setVoiceState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const clean = text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/#+\s/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = matchedVoice?.lang || currentLang.speech;
    if (matchedVoice) utter.voice = matchedVoice;
    utter.rate = 1.0;
    utter.onstart = () => {
      setVoiceState('speaking');
      setPlaybackEvent(`Speaking via ${matchedVoice ? matchedVoice.name : 'browser default voice'}…`);
    };
    utter.onpause = () => {
      setVoiceState('paused');
      setPlaybackEvent('Playback paused.');
    };
    utter.onresume = () => {
      setVoiceState('speaking');
      setPlaybackEvent('Playback resumed.');
    };
    utter.onend = () => {
      setVoiceState('idle');
      setPlaybackEvent('Playback completed.');
    };
    utter.onerror = (ev) => {
      setVoiceState('idle');
      setPlaybackEvent(`Audio error: ${ev.error || 'playback interrupted'}`);
    };
    window.speechSynthesis.speak(utter);
  };

  const askKanoraVoice = async (queryText) => {
    const q = queryText.trim();
    if (!q) return;
    setVoiceState('thinking');
    setTranscript(q);
    setStatusMsg('');
    try {
      const res = await api.chat(q, language, 6);
      setLastAnswer(res.answer);
      setCitations(res.citations || []);
      setHistory((prev) => [{ q, a: res.answer, citations: res.citations || [] }, ...prev.slice(0, 5)]);
      if (onLogMessage) onLogMessage(q, res);
      speakText(res.answer);
    } catch (err) {
      setStatusMsg(err.message);
      setVoiceState('idle');
    }
  };

  const startListening = async () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setStatusMsg('Speech-to-text (Web Speech API) is not supported in this browser. Use the text fallback below.');
      return;
    }
    if (!isSecure) {
      setStatusMsg('Microphone access requires HTTPS or localhost / 127.0.0.1.');
      return;
    }

    const ok = await verifyMicrophonePermission();
    if (!ok) return;

    if (ttsSupported) window.speechSynthesis.cancel();
    setStatusMsg('');
    setPlaybackEvent('');
    setTranscript('');
    activeTranscriptRef.current = '';

    const rec = new SpeechRec();
    rec.lang = currentLang.speech;
    rec.interimResults = true;
    rec.continuous = false;

    let finalText = '';
    rec.onstart = () => setVoiceState('listening');
    rec.onresult = (event) => {
      let live = '';
      for (let i = 0; i < event.results.length; i++) {
        live += event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
      }
      activeTranscriptRef.current = (finalText || live).trim();
      setTranscript(live);
    };
    rec.onerror = (ev) => {
      setVoiceState('idle');
      setStatusMsg(
        ev.error === 'not-allowed'
          ? 'Microphone permission denied. Allow mic access or use text fallback.'
          : ev.error === 'no-speech'
          ? 'No speech detected. Tap Talk and speak clearly into your microphone.'
          : `Speech recognition error: ${ev.error}`
      );
    };
    rec.onend = () => {
      const toAsk = (finalText || activeTranscriptRef.current).trim();
      if (toAsk) {
        askKanoraVoice(toAsk);
      } else {
        setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
      }
    };
    recognitionRef.current = rec;
    try {
      rec.start();
    } catch (err) {
      setStatusMsg(`Could not start microphone: ${err.message}`);
      setVoiceState('idle');
    }
  };

  const handlePauseResume = () => {
    if (!ttsSupported) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setVoiceState('paused');
    } else if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setVoiceState('speaking');
    }
  };

  const handleInterrupt = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    recognitionRef.current?.stop();
    setVoiceState('idle');
    setTimeout(() => startListening(), 150);
  };

  const handleStop = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    recognitionRef.current?.stop();
    setVoiceState('idle');
    setPlaybackEvent('Stopped.');
  };

  const handleReplay = () => {
    if (!lastAnswer) return;
    speakText(lastAnswer);
  };

  const handleFallbackSubmit = (e) => {
    e.preventDefault();
    if (!textFallback.trim()) return;
    const q = textFallback;
    setTextFallback('');
    askKanoraVoice(q);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Header & Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal">
            Live Voice Space
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Real microphone STT + speech synthesis grounded strictly in KLH_Document.pdf.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-full border-[1.5px] border-charcoal bg-cream-soft p-1 shadow-pill">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLanguage(l.code)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                language === l.code ? 'bg-orange text-cream-soft' : 'text-ink hover:bg-cream-deep'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real Browser Audio Capabilities Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className={`px-3.5 py-2.5 rounded-2xl border-[1.5px] border-charcoal flex items-center gap-2 ${speechSupported && isSecure ? 'bg-green-soft' : 'bg-yellow-soft'}`}>
          {speechSupported && isSecure ? <CheckCircle2 className="w-4 h-4 text-green shrink-0" /> : <AlertCircle className="w-4 h-4 text-orange shrink-0" />}
          <span className="font-bold text-charcoal">
            STT: {speechSupported ? (isSecure ? 'Supported' : 'Needs HTTPS/localhost') : 'Unsupported'}
          </span>
        </div>
        <div className={`px-3.5 py-2.5 rounded-2xl border-[1.5px] border-charcoal flex items-center gap-2 ${matchedVoice ? 'bg-green-soft' : 'bg-yellow-soft'}`}>
          {matchedVoice ? <CheckCircle2 className="w-4 h-4 text-green shrink-0" /> : <ShieldAlert className="w-4 h-4 text-orange shrink-0" />}
          <span className="font-bold text-charcoal truncate">
            TTS ({language.toUpperCase()}): {matchedVoice ? matchedVoice.lang : ttsSupported ? 'No native voice pack' : 'Unsupported'}
          </span>
        </div>
        <button
          type="button"
          onClick={verifyMicrophonePermission}
          className={`px-3.5 py-2.5 rounded-2xl border-[1.5px] border-charcoal flex items-center gap-2 text-left hover:bg-yellow-soft transition-colors ${micStatus === 'granted' ? 'bg-green-soft' : micStatus === 'denied' ? 'bg-blush-soft' : 'bg-cream-soft'}`}
        >
          <Mic className="w-4 h-4 shrink-0" />
          <span className="font-bold text-charcoal truncate">
            Mic: {micStatus === 'granted' ? `${micDevices.length || 1} device(s) ready` : micStatus === 'denied' ? 'Permission denied' : 'Click to test mic'}
          </span>
        </button>
      </div>

      {/* Main Stage Card */}
      <div className="editorial-card bg-cream-soft p-6 sm:p-10 flex flex-col items-center text-center space-y-6 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-lavender-soft border border-charcoal/20 pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-yellow-soft border border-charcoal/20 pointer-events-none" />

        <div className="relative z-10">
          <KanoraOrb
            state={voiceState === 'paused' ? 'idle' : voiceState}
            size="lg"
            onClick={voiceState === 'listening' ? handleStop : startListening}
          />
        </div>

        {/* Full Playback Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={voiceState === 'listening' ? handleStop : startListening}
            className={`editorial-pill inline-flex items-center gap-2 px-5 py-3 font-bold text-sm ${
              voiceState === 'listening'
                ? 'bg-green text-cream-soft'
                : 'bg-orange text-cream-soft hover:bg-orange-hover'
            }`}
          >
            {voiceState === 'listening' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {voiceState === 'listening' ? 'Stop Mic' : 'Talk'}
          </button>

          <button
            type="button"
            onClick={handlePauseResume}
            disabled={voiceState !== 'speaking' && voiceState !== 'paused'}
            className="editorial-pill inline-flex items-center gap-1.5 px-4 py-3 bg-yellow-soft text-charcoal font-bold text-sm disabled:opacity-40"
          >
            {voiceState === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            {voiceState === 'paused' ? 'Resume' : 'Pause'}
          </button>

          <button
            type="button"
            onClick={handleInterrupt}
            className="editorial-pill inline-flex items-center gap-1.5 px-4 py-3 bg-lavender text-cream-soft font-bold text-sm"
          >
            <Hand className="w-4 h-4" />
            Interrupt
          </button>

          <button
            type="button"
            onClick={handleStop}
            className="editorial-pill inline-flex items-center gap-1.5 px-4 py-3 bg-cream text-charcoal font-bold text-sm hover:bg-blush-soft"
          >
            <Square className="w-4 h-4" />
            Stop
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (next && ttsSupported) window.speechSynthesis.cancel();
            }}
            className={`editorial-pill inline-flex items-center gap-1.5 px-4 py-3 font-bold text-sm ${
              muted ? 'bg-charcoal text-cream-soft' : 'bg-cream text-charcoal'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {muted ? 'Muted' : 'Unmuted'}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            disabled={!lastAnswer}
            className="editorial-pill inline-flex items-center gap-1.5 px-4 py-3 bg-green-soft text-charcoal font-bold text-sm disabled:opacity-40"
          >
            <RotateCcw className="w-4 h-4" />
            Replay
          </button>
        </div>

        {(statusMsg || playbackEvent) && (
          <div className="relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-yellow-soft border-[1.5px] border-charcoal text-xs font-semibold text-charcoal max-w-xl">
            <AlertCircle className="w-4 h-4 text-orange shrink-0" />
            <span>{statusMsg || playbackEvent}</span>
          </div>
        )}

        {/* Live Transcript & AI Response */}
        <div className="relative z-10 w-full max-w-2xl space-y-3 text-left">
          {transcript && (
            <div className="p-4 rounded-2xl bg-white border-[1.5px] border-charcoal">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted mb-1">
                Live Transcript ({currentLang.label})
              </div>
              <p className="text-sm font-semibold text-charcoal">{transcript}</p>
            </div>
          )}

          {lastAnswer && (
            <div className="p-4 rounded-2xl bg-green-soft/65 border-[1.5px] border-charcoal space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-charcoal">
                KANORA Response
              </div>
              <p className="text-sm text-ink whitespace-pre-line leading-relaxed">
                {lastAnswer.replace(/\*\*/g, '').replace(/\*/g, '')}
              </p>
              {citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {citations.map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSelectCitation(c, citations)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream-soft border border-charcoal text-[11px] font-bold hover:bg-yellow-soft"
                    >
                      <BookOpen className="w-3 h-3 text-lavender" />
                      p.{c.page_number} · {c.section.slice(0, 26)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Text Fallback */}
        <form onSubmit={handleFallbackSubmit} className="relative z-10 w-full max-w-2xl pt-2">
          <div className="text-[11px] font-bold text-muted mb-1.5 text-left px-2">
            {speechSupported ? 'Or type your question (always available):' : 'Text fallback (STT unsupported in this browser):'}
          </div>
          <div className="flex items-center gap-2 p-1.5 rounded-full editorial-input shadow-pill">
            <input
              type="text"
              value={textFallback}
              onChange={(e) => setTextFallback(e.target.value)}
              placeholder={currentLang.prompt}
              className="flex-1 bg-transparent px-3 py-1.5 text-sm text-charcoal placeholder:text-muted/80 min-w-0 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!textFallback.trim() || voiceState === 'thinking'}
              className="px-4 py-2 rounded-full bg-charcoal text-cream-soft text-xs font-bold inline-flex items-center gap-1.5 hover:bg-orange transition-colors disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </div>
        </form>
      </div>

      {history.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="font-display font-bold text-base text-charcoal">Recent Voice Turns</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {history.map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setTranscript(item.q);
                  setLastAnswer(item.a);
                  setCitations(item.citations);
                }}
                className="text-left p-4 rounded-2xl bg-cream-soft border-[1.5px] border-charcoal hover:bg-yellow-soft transition-colors shadow-pill"
              >
                <div className="text-xs font-bold text-charcoal line-clamp-1">{item.q}</div>
                <div className="text-[11px] text-muted mt-1 line-clamp-2">{item.a.replace(/\*\*/g, '')}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
