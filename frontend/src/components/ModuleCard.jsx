import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ModuleIllustration } from './Illustrations';

export default function ModuleCard({ module, onOpen, index = 0 }) {
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(module)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.035, 0.35) }}
      className={`text-left group editorial-card editorial-card-interactive p-5 flex flex-col justify-between min-h-[192px] w-full ${
        module.span || ''
      }`}
      style={{ backgroundColor: module.bg }}
    >
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-cream-soft border border-charcoal text-charcoal">
            {module.number}
          </span>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-charcoal text-cream-soft">
            {module.tag}
          </span>
        </div>
        <div className="w-8 h-8 rounded-full bg-cream-soft border-[1.5px] border-charcoal flex items-center justify-center transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-yellow shrink-0">
          <ArrowUpRight className="w-4 h-4 text-charcoal" />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 mt-4 w-full">
        <div className="min-w-0 flex-1">
          <h3 className="font-display font-bold text-lg sm:text-xl text-charcoal leading-tight">
            {module.title}
          </h3>
          <p className="text-xs sm:text-[13px] text-ink/85 mt-1.5 leading-relaxed line-clamp-2">
            {module.description}
          </p>
        </div>
        <div className="shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
          <ModuleIllustration name={module.illustration} className="w-16 h-16 sm:w-[74px] sm:h-[74px]" />
        </div>
      </div>
    </motion.button>
  );
}
