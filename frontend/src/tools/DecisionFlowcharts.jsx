import React, { useEffect, useState } from 'react';
import { GitBranch, ArrowDown, BookOpen, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../api/client';

export default function DecisionFlowcharts({ onOpenPdf }) {
  const [charts, setCharts] = useState([]);
  const [activeId, setActiveId] = useState('attendance');

  useEffect(() => {
    api.getFlowcharts().then(setCharts).catch(() => {});
  }, []);

  const chart = charts.find((c) => c.id === activeId) || charts[0];

  return (
    <div className="space-y-6">
      <div className="editorial-card bg-orange-soft p-5 sm:p-6">
        <h2 className="font-display font-extrabold text-2xl text-charcoal flex items-center gap-2">
          <GitBranch className="w-6 h-6 text-orange" />
          AI Decision Flowcharts
        </h2>
        <p className="text-sm text-ink/85 mt-1">
          Visual rule trees translating complex KLEF regulations into instant YES / NO decisions.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {charts.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActiveId(c.id)}
            className={`editorial-pill px-4 py-2 text-xs font-bold ${
              activeId === c.id ? 'bg-charcoal text-cream-soft' : 'bg-cream-soft text-charcoal hover:bg-yellow-soft'
            }`}
          >
            {c.title}
          </button>
        ))}
      </div>

      {chart && (
        <div className="editorial-card bg-cream-soft p-5 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-charcoal/15">
            <h3 className="font-display font-bold text-xl text-charcoal">{chart.title}</h3>
            <button
              type="button"
              onClick={() => onOpenPdf(chart.page)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender-soft border border-charcoal text-xs font-bold hover:bg-yellow-soft"
            >
              <BookOpen className="w-3.5 h-3.5" /> View Source p.{chart.page}
            </button>
          </div>

          <div className="flex flex-col items-center space-y-3 py-2">
            {chart.nodes.map((node, i) => (
              <React.Fragment key={node.id}>
                {i > 0 && <ArrowDown className="w-5 h-5 text-charcoal" />}
                {node.type === 'decision' ? (
                  <div className="w-full max-w-2xl space-y-2.5">
                    <div className="p-4 rounded-2xl bg-yellow-soft border-[1.5px] border-charcoal shadow-pill text-center">
                      <div className="text-[10px] font-mono font-bold uppercase text-orange">Decision</div>
                      <div className="font-display font-bold text-base text-charcoal mt-0.5">
                        {node.label}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-2xl bg-green-soft border-[1.5px] border-charcoal text-xs">
                        <div className="font-bold text-charcoal flex items-center gap-1 mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green" /> YES
                        </div>
                        <p className="text-ink leading-relaxed">{node.yes}</p>
                      </div>
                      <div className="p-3 rounded-2xl bg-cream border-[1.5px] border-charcoal/50 text-xs">
                        <div className="font-bold text-charcoal flex items-center gap-1 mb-1">
                          <XCircle className="w-3.5 h-3.5 text-orange" /> NO
                        </div>
                        <p className="text-ink leading-relaxed">{node.no}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`w-full max-w-xl p-4 rounded-2xl border-[1.5px] border-charcoal shadow-pill text-center ${
                      node.type === 'start' ? 'bg-charcoal text-cream-soft' : 'bg-lavender-soft text-charcoal'
                    }`}
                  >
                    <div className="font-display font-bold text-base">{node.label}</div>
                    {node.detail && (
                      <p className={`text-xs mt-1 leading-relaxed ${node.type === 'start' ? 'text-cream/85' : 'text-ink'}`}>
                        {node.detail}
                      </p>
                    )}
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
