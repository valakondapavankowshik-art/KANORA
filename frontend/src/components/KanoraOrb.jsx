import React from 'react';
import { motion } from 'framer-motion';

/**
 * Original animated KANORA AI Voice Character / Orb.
 * States: 'idle' | 'listening' | 'thinking' | 'speaking'
 */
export default function KanoraOrb({ state = 'idle', size = 'lg', onClick }) {
  const isLg = size === 'lg';
  const dim = isLg ? 'w-56 h-56 sm:w-64 sm:h-64' : 'w-32 h-32';

  const palette = {
    idle: { core: '#FF6330', ring: '#FFD34D', glow: '#FFE3D8', label: 'Ready to listen' },
    listening: { core: '#67B98B', ring: '#FFD34D', glow: '#DCF2E5', label: 'Listening...' },
    thinking: { core: '#9875C9', ring: '#FF6330', glow: '#EBE2F8', label: 'Searching PDF...' },
    speaking: { core: '#FF6330', ring: '#9875C9', glow: '#FFF3C4', label: 'Speaking...' },
  }[state] || { core: '#FF6330', ring: '#FFD34D', glow: '#FFE3D8', label: 'Ready' };

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={onClick}
        className={`relative ${dim} flex items-center justify-center focus:outline-none group cursor-pointer`}
        aria-label={`KANORA voice orb — ${palette.label}`}
      >
        {/* Outer pulsing wave ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-[1.5px] border-charcoal/40"
          style={{ backgroundColor: palette.glow }}
          animate={
            state === 'listening'
              ? { scale: [1, 1.18, 1], opacity: [0.85, 0.35, 0.85] }
              : state === 'speaking'
              ? { scale: [1, 1.14, 0.98, 1.1, 1], opacity: [0.9, 0.5, 0.9, 0.6, 0.9] }
              : state === 'thinking'
              ? { scale: [1, 1.08, 1], rotate: [0, 180, 360] }
              : { scale: [1, 1.04, 1], opacity: [0.75, 0.55, 0.75] }
          }
          transition={{ duration: state === 'thinking' ? 3.5 : 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Secondary dashed orbit ring */}
        <motion.div
          className="absolute inset-4 rounded-full border-[2px] border-dashed border-charcoal/60"
          animate={{ rotate: state === 'thinking' ? 360 : state === 'speaking' ? -360 : 120 }}
          transition={{ duration: state === 'thinking' ? 4 : 18, repeat: Infinity, ease: 'linear' }}
        />

        {/* Character Body */}
        <motion.div
          className="relative w-[72%] h-[72%] rounded-[2.6rem] border-[2.5px] border-charcoal shadow-card-lg flex flex-col items-center justify-center"
          style={{ backgroundColor: palette.core }}
          animate={
            state === 'speaking'
              ? { y: [0, -6, 0, -4, 0], scale: [1, 1.04, 0.98, 1.03, 1] }
              : state === 'listening'
              ? { scale: [1, 1.05, 1] }
              : state === 'thinking'
              ? { rotate: [-4, 4, -4] }
              : { y: [0, -4, 0] }
          }
          transition={{ duration: state === 'speaking' ? 0.9 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Cute Antenna */}
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex flex-col items-center">
            <div
              className="w-4 h-4 rounded-full border-[2px] border-charcoal"
              style={{ backgroundColor: palette.ring }}
            />
            <div className="w-[2.5px] h-3.5 bg-charcoal" />
          </div>

          {/* Side ears */}
          <div
            className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-10 rounded-full border-[2px] border-charcoal"
            style={{ backgroundColor: palette.ring }}
          />
          <div
            className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-10 rounded-full border-[2px] border-charcoal"
            style={{ backgroundColor: palette.ring }}
          />

          {/* Face visor */}
          <div className="w-[78%] h-[48%] bg-charcoal rounded-[1.5rem] flex flex-col items-center justify-center gap-2 px-3">
            {/* Eyes */}
            <div className="flex items-center gap-5">
              <motion.span
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-yellow block"
                animate={
                  state === 'thinking'
                    ? { y: [0, -3, 0], scaleX: [1, 0.8, 1] }
                    : state === 'listening'
                    ? { scale: [1, 1.25, 1] }
                    : { scaleY: [1, 1, 0.15, 1] }
                }
                transition={{ duration: state === 'idle' ? 3.8 : 0.9, repeat: Infinity }}
              />
              <motion.span
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-green block"
                animate={
                  state === 'thinking'
                    ? { y: [0, 3, 0], scaleX: [1, 0.8, 1] }
                    : state === 'listening'
                    ? { scale: [1, 1.25, 1] }
                    : { scaleY: [1, 1, 0.15, 1] }
                }
                transition={{ duration: state === 'idle' ? 3.8 : 0.9, repeat: Infinity }}
              />
            </div>

            {/* Expressive Mouth / Equalizer */}
            {state === 'speaking' || state === 'listening' ? (
              <div className="flex items-end gap-1 h-4">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <motion.span
                    key={bar}
                    className="w-1.5 rounded-full bg-cream"
                    animate={{ height: [4, 15, 6, 13, 4] }}
                    transition={{
                      duration: 0.65,
                      delay: bar * 0.08,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </div>
            ) : state === 'thinking' ? (
              <div className="flex items-center gap-1.5 h-3">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="w-2 h-2 rounded-full bg-lavender"
                    animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                    transition={{ duration: 0.8, delay: dot * 0.18, repeat: Infinity }}
                  />
                ))}
              </div>
            ) : (
              <div className="w-7 h-2.5 border-b-[2.5px] border-cream rounded-b-full" />
            )}
          </div>
        </motion.div>
      </button>

      {isLg && (
        <span className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream-soft border-[1.5px] border-charcoal shadow-pill text-xs font-bold text-charcoal">
          <span
            className="w-2.5 h-2.5 rounded-full border border-charcoal"
            style={{ backgroundColor: palette.core }}
          />
          {palette.label}
        </span>
      )}
    </div>
  );
}
