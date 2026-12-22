import React from 'react';
import {
  Home,
  MessageSquare,
  Mic,
  LayoutGrid,
  History,
  FileText,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  FolderKanban,
  Settings,
  GraduationCap,
} from 'lucide-react';
import { KanoraMark } from './Illustrations';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home, badge: null },
  { id: 'chat', label: 'Ask KANORA', icon: MessageSquare, badge: 'KLH' },
  { id: 'studio', label: 'Doc Studio', icon: FolderKanban, badge: 'New' },
  { id: 'classroom', label: 'AI Classroom', icon: GraduationCap, badge: 'T21' },
  { id: 'voice', label: 'Voice Space', icon: Mic, badge: 'Live' },
  { id: 'tools', label: 'Academic Tools', icon: LayoutGrid, badge: '10' },
  { id: 'history', label: 'History', icon: History, badge: null },
  { id: 'settings', label: 'Settings & Health', icon: Settings, badge: null },
];

export default function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  onOpenPdf,
  stats,
}) {
  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 h-screen sticky top-0 bg-cream-soft border-r-[1.5px] border-charcoal transition-all duration-200 z-30 ${
        collapsed ? 'w-[78px]' : 'w-[248px]'
      }`}
    >
      {/* Brand header */}
      <div className="h-[72px] px-4 flex items-center justify-between border-b-[1.5px] border-charcoal/15">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 text-left overflow-hidden group"
        >
          <KanoraMark className="w-9 h-9 shrink-0 transition-transform group-hover:-rotate-6" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display font-extrabold text-xl leading-none text-charcoal tracking-tight">
                KANORA
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted mt-1 truncate">
                Academic AI
              </div>
            </div>
          )}
        </button>
        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-xl border border-charcoal/20 hover:border-charcoal hover:bg-yellow-soft transition-colors text-charcoal shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all border-[1.5px] ${
                active
                  ? 'bg-orange text-cream-soft border-charcoal shadow-pill'
                  : 'bg-transparent text-ink border-transparent hover:bg-cream-deep/80 hover:border-charcoal/20'
              } ${collapsed ? 'justify-center' : 'justify-between'}`}
              title={collapsed ? item.label : undefined}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.badge && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-charcoal ${
                    active ? 'bg-yellow text-charcoal' : 'bg-cream-soft text-charcoal'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-charcoal/15 space-y-1.5">
          {!collapsed && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted">
              Shortcuts
            </div>
          )}
          <button
            onClick={() => onOpenPdf(12)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-sm font-medium text-ink hover:bg-lavender-soft transition-colors border border-transparent hover:border-charcoal/20 ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Open KLH_Document.pdf"
          >
            <FileText className="w-[18px] h-[18px] shrink-0 text-lavender" />
            {!collapsed && <span className="truncate">KLH PDF Viewer</span>}
          </button>
          <button
            onClick={() => onNavigate('tools', 'verification')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-sm font-medium text-ink hover:bg-green-soft transition-colors border border-transparent hover:border-charcoal/20 ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Evidence Command Center"
          >
            <ShieldCheck className="w-[18px] h-[18px] shrink-0 text-green" />
            {!collapsed && <span className="truncate">10-Query Audit</span>}
          </button>
        </div>
      </nav>

      {/* Bottom RAG status badge */}
      <div className="p-3 border-t-[1.5px] border-charcoal/15">
        {collapsed ? (
          <div
            className="w-10 h-10 mx-auto rounded-2xl bg-green-soft border-[1.5px] border-charcoal flex items-center justify-center"
            title="Hybrid RAG Active"
          >
            <Sparkles className="w-4 h-4 text-charcoal" />
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-yellow-soft border-[1.5px] border-charcoal shadow-pill">
            <div className="flex items-center gap-2 text-xs font-bold text-charcoal">
              <span className="w-2 h-2 rounded-full bg-green border border-charcoal animate-pulse" />
              RAG Index Ready
            </div>
            <p className="text-[11px] text-ink/80 mt-1 leading-snug">
              {stats ? `${stats.pages} pages · ${stats.chunks} chunks` : 'KLH_Document.pdf'}
            </p>
            <p className="text-[10px] font-mono text-muted mt-1 truncate">
              {stats?.provider?.label || 'Connecting backend...'}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
