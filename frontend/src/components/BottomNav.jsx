import React from 'react';
import { Home, MessageSquare, Mic, LayoutGrid, History } from 'lucide-react';

const ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'tools', label: 'Tools', icon: LayoutGrid },
  { id: 'history', label: 'History', icon: History },
];

export default function BottomNav({ activeRoute, onNavigate }) {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-cream-soft/95 backdrop-blur-sm border-t-[1.5px] border-charcoal px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 gap-1 py-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all ${
                active
                  ? 'bg-orange text-cream-soft border-[1.5px] border-charcoal shadow-pill'
                  : 'text-ink hover:bg-cream-deep/70 border-[1.5px] border-transparent'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-0.5 leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
