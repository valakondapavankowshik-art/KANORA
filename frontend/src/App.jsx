import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Menu, X, MessageSquare, Mic, LayoutGrid, Home, History, PanelRightOpen, PanelRightClose, FolderKanban, Settings, GraduationCap } from 'lucide-react';
import { api } from './api/client';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import EvidencePanel from './components/EvidencePanel';
import { KanoraMark } from './components/Illustrations';
import Dashboard from './pages/Dashboard';
import ChatPage from './pages/ChatPage';
import VoicePage from './pages/VoicePage';
import ToolsPage from './pages/ToolsPage';
import HistoryPage from './pages/HistoryPage';
import SmartDocumentStudio from './pages/SmartDocumentStudio';
import SettingsDiagnostics from './pages/SettingsDiagnostics';
import AIClassroom from './pages/AIClassroom';

const STORAGE_KEY = 'kanora_chat_sessions_v1';

function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState('home'); // home | chat | voice | tools | history
  const [activeTool, setActiveTool] = useState('attendance');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [mobileEvidenceOpen, setMobileEvidenceOpen] = useState(false);
  const [selectedPage, setSelectedPage] = useState(12);
  const [activeCitation, setActiveCitation] = useState(null);
  const [panelCitations, setPanelCitations] = useState([]);

  const [stats, setStats] = useState(null);
  const [language, setLanguage] = useState('en');

  // Chat sessions state
  const [sessions, setSessions] = useState(loadSessions);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const refreshStats = () => {
    api.stats().then(setStats).catch(() => {});
  };

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 30)));
    } catch {
      // ignore quota error
    }
  }, [sessions]);

  const handleNavigate = (route, toolId = null) => {
    setActiveRoute(route);
    if (toolId) setActiveTool(toolId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    // Open right evidence panel on desktop automatically when entering chat
    if (route === 'chat' && window.innerWidth >= 1280) {
      setEvidenceOpen(true);
    }
  };

  const handleOpenPdf = (pageNum = 12, citation = null) => {
    setSelectedPage(pageNum);
    setActiveCitation(citation);
    if (window.innerWidth >= 1280) {
      setEvidenceOpen(true);
    } else {
      setMobileEvidenceOpen(true);
    }
  };

  const handleSelectCitation = (citation, allCites = []) => {
    setPanelCitations(allCites);
    handleOpenPdf(citation.page_number, citation);
  };

  const persistMessages = (sid, nextMsgs) => {
    const firstUser = nextMsgs.find((m) => m.role === 'user');
    const title = firstUser ? firstUser.text.slice(0, 64) : 'KANORA Chat';
    const updated = { id: sid, title, messages: nextMsgs, updatedAt: Date.now() };
    setSessions((prev) => [updated, ...prev.filter((s) => s.id !== sid)]);
    api.saveSession(updated).catch(() => {});
  };

  const sendMessage = async (queryText) => {
    const q = queryText.trim();
    if (!q) return;

    const sid = currentSessionId || `s-${Date.now()}`;
    if (!currentSessionId) setCurrentSessionId(sid);

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: q };
    const optimistic = [...messages, userMsg];
    setMessages(optimistic);
    setChatLoading(true);
    setActiveRoute('chat');

    try {
      const res = await api.chat(q, language, 8);
      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.answer,
        citations: res.citations || [],
        is_in_scope: res.is_in_scope,
        confidence: res.confidence,
        provider: res.provider,
        follow_ups: res.follow_ups || [],
      };
      const finalMsgs = [...optimistic, botMsg];
      setMessages(finalMsgs);
      persistMessages(sid, finalMsgs);
      if (res.citations && res.citations.length > 0) {
        setPanelCitations(res.citations);
        setSelectedPage(res.citations[0].page_number);
        setActiveCitation(res.citations[0]);
        if (window.innerWidth >= 1280) setEvidenceOpen(true);
      }
    } catch (err) {
      const errMsg = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        text: `Unable to reach KANORA backend: ${err.message}. Please ensure FastAPI is running on port 8000.`,
        is_in_scope: false,
        provider: 'Connection Error',
        citations: [],
      };
      setMessages([...optimistic, errMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    setMessages((prev) => prev.slice(0, -1));
    sendMessage(lastUser.text);
  };

  const handleNewChat = () => {
    setCurrentSessionId(null);
    setMessages([]);
    setActiveRoute('chat');
  };

  const handleLogVoiceMessage = (q, res) => {
    const sid = `v-${Date.now()}`;
    const msgs = [
      { id: `vu-${Date.now()}`, role: 'user', text: q },
      {
        id: `va-${Date.now() + 1}`,
        role: 'assistant',
        text: res.answer,
        citations: res.citations || [],
        is_in_scope: res.is_in_scope,
        confidence: res.confidence,
        provider: res.provider,
      },
    ];
    persistMessages(sid, msgs);
  };

  const handleResumeSession = (sid) => {
    const s = sessions.find((item) => item.id === sid);
    if (!s) return;
    setCurrentSessionId(s.id);
    setMessages(s.messages);
    setActiveRoute('chat');
    const lastBot = [...s.messages].reverse().find((m) => m.role === 'assistant' && m.citations?.length);
    if (lastBot) {
      setPanelCitations(lastBot.citations);
      setSelectedPage(lastBot.citations[0].page_number);
      setActiveCitation(lastBot.citations[0]);
    }
  };

  const handleDeleteSession = (sid) => {
    setSessions((prev) => prev.filter((s) => s.id !== sid));
    api.deleteSession(sid).catch(() => {});
    if (currentSessionId === sid) {
      setCurrentSessionId(null);
      setMessages([]);
    }
  };

  return (
    <div className="min-h-screen flex paper-canvas text-charcoal overflow-x-clip">
      {/* Persistent Collapsible Left Sidebar (Desktop) */}
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onOpenPdf={(p) => handleOpenPdf(p)}
        stats={stats}
      />

      {/* Center Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Bar (compact on mobile, helpful evidence toggle on desktop) */}
        <header className="sticky top-0 z-20 h-[62px] md:h-[64px] bg-cream/90 backdrop-blur-sm border-b-[1.5px] border-charcoal/15 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl border-[1.5px] border-charcoal bg-cream-soft"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="flex items-center gap-2 md:hidden"
            >
              <KanoraMark className="w-7 h-7" />
              <span className="font-display font-extrabold text-lg text-charcoal">KANORA</span>
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-muted truncate">
              <span className="font-display font-extrabold text-charcoal">KANORA</span>
              <span>/</span>
              <span className="capitalize text-ink">
                {activeRoute === 'home' ? 'Overview' : activeRoute === 'tools' ? activeTool.replace('-', ' ') : activeRoute}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1280) {
                  setEvidenceOpen((o) => !o);
                } else {
                  setMobileEvidenceOpen(true);
                }
              }}
              className={`editorial-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                evidenceOpen ? 'bg-lavender text-cream-soft' : 'bg-cream-soft text-charcoal hover:bg-yellow-soft'
              }`}
            >
              <span className="hidden xl:inline-flex items-center gap-1.5">
                {evidenceOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                {evidenceOpen ? 'Hide PDF' : 'Evidence PDF'}
              </span>
              <span className="xl:hidden inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                PDF
              </span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoute}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeRoute === 'home' && (
                <Dashboard
                  onNavigate={handleNavigate}
                  onAskQuick={(q) => sendMessage(q)}
                  onOpenPdf={(p) => handleOpenPdf(p)}
                  stats={stats}
                />
              )}

              {activeRoute === 'chat' && (
                <ChatPage
                  messages={messages}
                  loading={chatLoading}
                  language={language}
                  onLanguageChange={setLanguage}
                  onSendMessage={sendMessage}
                  onRegenerate={handleRegenerate}
                  onNewChat={handleNewChat}
                  onSelectCitation={handleSelectCitation}
                  onToggleEvidence={() => {
                    if (window.innerWidth >= 1280) setEvidenceOpen(true);
                    else setMobileEvidenceOpen(true);
                  }}
                  evidenceOpen={evidenceOpen}
                />
              )}

              {activeRoute === 'voice' && (
                <VoicePage
                  onSelectCitation={handleSelectCitation}
                  onLogMessage={handleLogVoiceMessage}
                />
              )}

              {activeRoute === 'tools' && (
                <ToolsPage
                  activeTool={activeTool}
                  onSelectTool={setActiveTool}
                  onOpenPdf={(p) => handleOpenPdf(p)}
                  onSelectCitation={handleSelectCitation}
                  stats={stats}
                  onIndexUpdated={refreshStats}
                />
              )}

              {activeRoute === 'history' && (
                <HistoryPage
                  sessions={sessions}
                  onResume={handleResumeSession}
                  onDelete={handleDeleteSession}
                  onClearAll={() => {
                    setSessions([]);
                    setCurrentSessionId(null);
                    setMessages([]);
                  }}
                  onNewChat={handleNewChat}
                />
              )}

              {activeRoute === 'studio' && <SmartDocumentStudio />}

              {activeRoute === 'classroom' && <AIClassroom />}

              {activeRoute === 'settings' && (
                <SettingsDiagnostics onOpenPdf={(p) => handleOpenPdf(p)} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 pb-24 md:pb-5 pt-2 text-center text-[11px] font-medium text-muted no-print">
          <span className="font-bold text-charcoal">KANORA</span> · Founded by{' '}
          <span className="font-bold text-ink">Team Kanora</span> (AUDITORIUM) — Patlolla Harini, Sravya Kusetty, Charitha &amp; Manisha
        </footer>
      </div>

      {/* Right-Side Collapsible Evidence & PDF Preview Panel (Desktop XL+) */}
      <EvidencePanel
        isOpen={evidenceOpen}
        onClose={() => setEvidenceOpen(false)}
        selectedPage={selectedPage}
        onSelectPage={(p, cite = null) => {
          setSelectedPage(p);
          if (cite) setActiveCitation(cite);
        }}
        activeCitation={activeCitation}
        citations={panelCitations}
      />

      {/* Mobile PDF Viewer Sheet */}
      <EvidencePanel
        isOpen={mobileEvidenceOpen}
        onClose={() => setMobileEvidenceOpen(false)}
        selectedPage={selectedPage}
        onSelectPage={(p, cite = null) => {
          setSelectedPage(p);
          if (cite) setActiveCitation(cite);
        }}
        activeCitation={activeCitation}
        citations={panelCitations}
        mobileSheet
      />

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-charcoal/40 backdrop-blur-[2px] flex">
          <div className="w-[270px] h-full bg-cream-soft border-r-[2px] border-charcoal p-5 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <KanoraMark className="w-8 h-8" />
                  <div>
                    <div className="font-display font-extrabold text-lg leading-none">KANORA</div>
                    <div className="text-[10px] text-muted font-semibold mt-0.5">Academic Companion</div>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-xl border border-charcoal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {[
                  { id: 'home', label: 'Home Dashboard', icon: Home },
                  { id: 'chat', label: 'Ask KANORA', icon: MessageSquare },
                  { id: 'studio', label: 'Smart Document Studio', icon: FolderKanban },
                  { id: 'classroom', label: 'AI Classroom (Team 21)', icon: GraduationCap },
                  { id: 'voice', label: 'Live Voice Space', icon: Mic },
                  { id: 'tools', label: 'Academic Tools (10)', icon: LayoutGrid },
                  { id: 'history', label: 'Conversation History', icon: History },
                  { id: 'settings', label: 'Settings & Diagnostics', icon: Settings },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold border-[1.5px] ${
                        activeRoute === item.id
                          ? 'bg-orange text-cream-soft border-charcoal shadow-pill'
                          : 'border-transparent hover:bg-cream-deep'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="p-3 rounded-2xl bg-yellow-soft border-[1.5px] border-charcoal text-xs">
              <div className="font-bold">KLH_Document.pdf</div>
              <div className="text-muted font-mono mt-0.5">
                {stats ? `${stats.pages} pages · ${stats.chunks} chunks` : 'Indexed RAG'}
              </div>
            </div>
          </div>
          <button className="flex-1" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" />
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <BottomNav activeRoute={activeRoute} onNavigate={handleNavigate} />
    </div>
  );
}
