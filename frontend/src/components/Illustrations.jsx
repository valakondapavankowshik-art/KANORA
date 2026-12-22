import React from 'react';

/**
 * Original editorial-style SVG illustrations for KANORA.
 * Warm cream, orange (#FF6330), lavender (#9875C9), yellow (#FFD34D),
 * green (#67B98B), and crisp charcoal (#202020) outlines.
 */

export function KanoraMark({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="18" fill="#FF6330" stroke="#202020" strokeWidth="3.2" />
      <path d="M21 18v28M21 32l17-14M28 27l14 19" stroke="#F7F1E3" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="45" cy="18" r="5" fill="#FFD34D" stroke="#202020" strokeWidth="2.5" />
    </svg>
  );
}

export function HeroIllustration({ className = 'w-full h-auto' }) {
  return (
    <svg viewBox="0 0 420 280" className={className} fill="none" aria-label="KANORA academic companion illustration">
      {/* Decorative soft editorial shapes */}
      <circle cx="220" cy="145" r="108" fill="#FFF3C4" stroke="#202020" strokeWidth="2" strokeDasharray="6 6" />
      <path d="M44 218c38-22 92-18 140 6 58 28 134 22 192-10v48H44v-44z" fill="#67B98B" stroke="#202020" strokeWidth="2.2" strokeLinejoin="round" />

      {/* Stacked books on left */}
      <g transform="translate(52,170)">
        <rect x="0" y="34" width="84" height="22" rx="6" fill="#9875C9" stroke="#202020" strokeWidth="2.2" />
        <line x1="12" y1="45" x2="70" y2="45" stroke="#F7F1E3" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="8" y="14" width="76" height="20" rx="6" fill="#FF6330" stroke="#202020" strokeWidth="2.2" />
        <rect x="18" y="-4" width="60" height="18" rx="5" fill="#FFD34D" stroke="#202020" strokeWidth="2.2" />
        <circle cx="48" cy="5" r="3" fill="#202020" />
      </g>

      {/* Friendly student silhouette reading tablet */}
      <g transform="translate(106,68)">
        {/* Hair/Back */}
        <circle cx="52" cy="40" r="24" fill="#202020" />
        {/* Face */}
        <circle cx="56" cy="42" r="17" fill="#F2C7A5" stroke="#202020" strokeWidth="2" />
        {/* Glasses */}
        <circle cx="52" cy="42" r="5" fill="#FBF8F1" stroke="#202020" strokeWidth="1.8" />
        <circle cx="64" cy="42" r="5" fill="#FBF8F1" stroke="#202020" strokeWidth="1.8" />
        <line x1="57" y1="42" x2="59" y2="42" stroke="#202020" strokeWidth="1.8" />
        {/* Smile */}
        <path d="M54 50c3 3 6 3 8 0" stroke="#202020" strokeWidth="1.8" strokeLinecap="round" />
        {/* Graduation cap */}
        <polygon points="26,24 55,10 86,23 56,34" fill="#202020" />
        <line x1="78" y1="22" x2="82" y2="40" stroke="#FFD34D" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="82" cy="42" r="3.2" fill="#FFD34D" stroke="#202020" strokeWidth="1.5" />
        {/* Sweater body */}
        <path d="M26 116c2-34 14-50 32-50s32 16 34 50l-66 0z" fill="#9875C9" stroke="#202020" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Scarf/collar */}
        <path d="M42 66c8 8 22 8 28 0" fill="#FFD34D" stroke="#202020" strokeWidth="2" />
        {/* Open book held in hands */}
        <path d="M62 96l34-12 22 10-32 14z" fill="#FBF8F1" stroke="#202020" strokeWidth="2" strokeLinejoin="round" />
        <line x1="78" y1="90" x2="96" y2="98" stroke="#FF6330" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Friendly KANORA AI Robot Companion */}
      <g transform="translate(244,82)">
        {/* Antenna */}
        <line x1="56" y1="22" x2="56" y2="4" stroke="#202020" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="56" cy="2" r="6" fill="#FF6330" stroke="#202020" strokeWidth="2.2" />
        {/* Head */}
        <rect x="14" y="22" width="84" height="62" rx="22" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" />
        {/* Ears */}
        <rect x="4" y="42" width="10" height="22" rx="5" fill="#FFD34D" stroke="#202020" strokeWidth="2" />
        <rect x="98" y="42" width="10" height="22" rx="5" fill="#FFD34D" stroke="#202020" strokeWidth="2" />
        {/* Visor */}
        <rect x="26" y="36" width="60" height="32" rx="14" fill="#202020" />
        {/* Expressive eyes */}
        <circle cx="44" cy="51" r="6" fill="#FFD34D" />
        <circle cx="68" cy="51" r="6" fill="#67B98B" />
        <path d="M51 59c3 3 7 3 10 0" stroke="#F7F1E3" strokeWidth="2.2" strokeLinecap="round" />
        {/* Body */}
        <rect x="28" y="90" width="56" height="44" rx="16" fill="#FF6330" stroke="#202020" strokeWidth="2.4" />
        {/* Chest badge */}
        <rect x="42" y="102" width="28" height="18" rx="6" fill="#FBF8F1" stroke="#202020" strokeWidth="2" />
        <circle cx="56" cy="111" r="4" fill="#9875C9" />
        {/* Waving hand */}
        <path d="M84 104c14-12 22-18 24-28" stroke="#202020" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="108" cy="74" r="7" fill="#FFD34D" stroke="#202020" strokeWidth="2" />
      </g>

      {/* Floating citation card */}
      <g transform="translate(228,28)">
        <rect x="0" y="0" width="96" height="38" rx="12" fill="#FBF8F1" stroke="#202020" strokeWidth="2" />
        <circle cx="16" cy="19" r="7" fill="#67B98B" stroke="#202020" strokeWidth="1.6" />
        <path d="M13 19l2 2 4-4" stroke="#202020" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="30" y="12" width="48" height="5" rx="2.5" fill="#202020" />
        <rect x="30" y="22" width="32" height="5" rx="2.5" fill="#9875C9" />
      </g>

      {/* Floating sparkles */}
      <path d="M78 72l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10z" fill="#FF6330" stroke="#202020" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M366 96l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" fill="#FFD34D" stroke="#202020" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="196" cy="48" r="6" fill="#9875C9" stroke="#202020" strokeWidth="1.8" />
    </svg>
  );
}

export function ModuleIllustration({ name, className = 'w-16 h-16' }) {
  switch (name) {
    case 'assistant':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="10" y="16" width="52" height="36" rx="14" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" />
          <path d="M24 52l-6 12 16-12" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="20" y="27" width="32" height="5" rx="2.5" fill="#FF6330" />
          <rect x="20" y="37" width="22" height="5" rx="2.5" fill="#202020" />
          <circle cx="62" cy="20" r="10" fill="#FFD34D" stroke="#202020" strokeWidth="2.2" />
          <path d="M58 20h8M62 16v8" stroke="#202020" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'voice':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <circle cx="40" cy="40" r="28" fill="#FBF8F1" stroke="#202020" strokeWidth="2.2" strokeDasharray="4 4" />
          <rect x="22" y="33" width="6" height="14" rx="3" fill="#9875C9" stroke="#202020" strokeWidth="1.8" />
          <rect x="31" y="23" width="6" height="34" rx="3" fill="#FF6330" stroke="#202020" strokeWidth="1.8" />
          <rect x="40" y="17" width="6" height="46" rx="3" fill="#FFD34D" stroke="#202020" strokeWidth="1.8" />
          <rect x="49" y="27" width="6" height="26" rx="3" fill="#67B98B" stroke="#202020" strokeWidth="1.8" />
          <rect x="58" y="35" width="5" height="10" rx="2.5" fill="#9875C9" stroke="#202020" strokeWidth="1.8" />
        </svg>
      );
    case 'attendance':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="12" y="18" width="56" height="48" rx="12" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" />
          <path d="M12 30h56" stroke="#202020" strokeWidth="2.2" />
          <rect x="24" y="11" width="6" height="14" rx="3" fill="#FF6330" stroke="#202020" strokeWidth="2" />
          <rect x="50" y="11" width="6" height="14" rx="3" fill="#FF6330" stroke="#202020" strokeWidth="2" />
          <circle cx="30" cy="44" r="7" fill="#67B98B" stroke="#202020" strokeWidth="2" />
          <path d="M27 44l2 2 4-4" stroke="#202020" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="44" y="40" width="14" height="5" rx="2.5" fill="#202020" />
          <rect x="24" y="55" width="34" height="4" rx="2" fill="#FFD34D" />
        </svg>
      );
    case 'eligibility':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <path d="M40 10l24 10v19c0 16-10 26-24 31C26 65 16 55 16 39V20l24-10z" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M40 18l16 7v13c0 11-7 18-16 22-9-4-16-11-16-22V25l16-7z" fill="#67B98B" stroke="#202020" strokeWidth="2" />
          <path d="M31 40l6 6 12-13" stroke="#FBF8F1" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'gpa':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="12" y="14" width="56" height="52" rx="12" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" />
          <rect x="22" y="42" width="9" height="16" rx="3" fill="#FFD34D" stroke="#202020" strokeWidth="2" />
          <rect x="35" y="32" width="9" height="26" rx="3" fill="#9875C9" stroke="#202020" strokeWidth="2" />
          <rect x="48" y="23" width="9" height="35" rx="3" fill="#4C93C4" stroke="#202020" strokeWidth="2" />
          <path d="M22 30l14-8 16 4" stroke="#FF6330" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'pdf':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <path d="M18 12h30l14 14v42H18V12z" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M48 12v14h14" fill="#FCE0E6" stroke="#202020" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="26" y="34" width="28" height="4.5" rx="2" fill="#202020" />
          <rect x="26" y="43" width="20" height="4.5" rx="2" fill="#DF6D89" />
          <circle cx="54" cy="54" r="11" fill="#FFD34D" stroke="#202020" strokeWidth="2.2" />
          <line x1="62" y1="62" x2="70" y2="70" stroke="#202020" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'companion':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <circle cx="29" cy="28" r="11" fill="#FF6330" stroke="#202020" strokeWidth="2.2" />
          <circle cx="52" cy="30" r="10" fill="#9875C9" stroke="#202020" strokeWidth="2.2" />
          <path d="M14 62c2-15 10-21 18-21s16 6 18 21H14z" fill="#FBF8F1" stroke="#202020" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M42 62c1-12 7-18 14-18s12 6 13 18H42z" fill="#67B98B" stroke="#202020" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'multilingual':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="10" y="16" width="38" height="30" rx="10" fill="#FBF8F1" stroke="#202020" strokeWidth="2.2" />
          <text x="29" y="37" textAnchor="middle" fontSize="18" fontWeight="800" fill="#202020" fontFamily="sans-serif">A</text>
          <rect x="32" y="36" width="38" height="30" rx="10" fill="#9875C9" stroke="#202020" strokeWidth="2.2" />
          <text x="51" y="57" textAnchor="middle" fontSize="16" fontWeight="800" fill="#F7F1E3" fontFamily="sans-serif">అ</text>
          <circle cx="58" cy="22" r="7" fill="#FFD34D" stroke="#202020" strokeWidth="2" />
        </svg>
      );
    case 'flowcharts':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="26" y="10" width="28" height="14" rx="5" fill="#FF6330" stroke="#202020" strokeWidth="2.2" />
          <path d="M40 24v10M40 34H22v10M40 34h18v10" stroke="#202020" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="10" y="44" width="24" height="16" rx="5" fill="#67B98B" stroke="#202020" strokeWidth="2.2" />
          <rect x="46" y="44" width="24" height="16" rx="5" fill="#FFD34D" stroke="#202020" strokeWidth="2.2" />
        </svg>
      );
    case 'letters':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="10" y="22" width="60" height="42" rx="10" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" />
          <path d="M12 24l28 22 28-22" stroke="#202020" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="56" cy="22" r="10" fill="#67B98B" stroke="#202020" strokeWidth="2" />
          <path d="M52 22l3 3 5-6" stroke="#FBF8F1" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'credits':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="14" y="48" width="52" height="15" rx="5" fill="#4C93C4" stroke="#202020" strokeWidth="2.2" />
          <rect x="18" y="33" width="44" height="15" rx="5" fill="#FFD34D" stroke="#202020" strokeWidth="2.2" />
          <rect x="24" y="18" width="32" height="15" rx="5" fill="#FF6330" stroke="#202020" strokeWidth="2.2" />
          <circle cx="40" cy="11" r="5" fill="#67B98B" stroke="#202020" strokeWidth="2" />
        </svg>
      );
    case 'verification':
    default:
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none">
          <rect x="12" y="14" width="56" height="52" rx="12" fill="#FBF8F1" stroke="#202020" strokeWidth="2.4" />
          <circle cx="28" cy="30" r="5" fill="#67B98B" stroke="#202020" strokeWidth="1.8" />
          <rect x="38" y="27" width="20" height="5" rx="2.5" fill="#202020" />
          <circle cx="28" cy="46" r="5" fill="#67B98B" stroke="#202020" strokeWidth="1.8" />
          <rect x="38" y="43" width="16" height="5" rx="2.5" fill="#DF6D89" />
          <path d="M24 58h32" stroke="#FFD34D" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
  }
}
