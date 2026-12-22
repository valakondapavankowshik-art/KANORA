import React from 'react';
import { TOOL_ITEMS } from '../data/modules';
import AttendanceCalc from '../tools/AttendanceCalc';
import ExamEligibility from '../tools/ExamEligibility';
import GpaCalculator from '../tools/GpaCalculator';
import PdfExplorer from '../tools/PdfExplorer';
import CampusCompanion from '../tools/CampusCompanion';
import MultilingualHub from '../tools/MultilingualHub';
import DecisionFlowcharts from '../tools/DecisionFlowcharts';
import LetterGenerator from '../tools/LetterGenerator';
import CreditPlanner from '../tools/CreditPlanner';
import VerificationCenter from '../tools/VerificationCenter';

export default function ToolsPage({
  activeTool,
  onSelectTool,
  onOpenPdf,
  onSelectCitation,
  stats,
  onIndexUpdated,
}) {
  const renderTool = () => {
    switch (activeTool) {
      case 'attendance':
        return <AttendanceCalc onOpenPdf={onOpenPdf} />;
      case 'eligibility':
        return <ExamEligibility onOpenPdf={onOpenPdf} />;
      case 'gpa':
        return <GpaCalculator onOpenPdf={onOpenPdf} />;
      case 'pdf-explorer':
        return <PdfExplorer onOpenPdf={onOpenPdf} onIndexUpdated={onIndexUpdated} />;
      case 'companion':
        return <CampusCompanion onOpenPdf={onOpenPdf} />;
      case 'multilingual':
        return <MultilingualHub onSelectCitation={onSelectCitation} />;
      case 'flowcharts':
        return <DecisionFlowcharts onOpenPdf={onOpenPdf} />;
      case 'letters':
        return <LetterGenerator />;
      case 'credits':
        return <CreditPlanner onOpenPdf={onOpenPdf} />;
      case 'verification':
      default:
        return <VerificationCenter stats={stats} onSelectCitation={onSelectCitation} />;
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-8">
      {/* Pill selector: scrollable on mobile, clean wrapped grid on desktop */}
      <div className="flex gap-2 overflow-x-auto md:flex-wrap md:overflow-visible pb-2 md:pb-0 -mx-1 px-1">
        {TOOL_ITEMS.map((tool) => {
          const active = activeTool === tool.toolId;
          return (
            <button
              key={tool.toolId}
              type="button"
              onClick={() => onSelectTool(tool.toolId)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border-[1.5px] border-charcoal transition-all whitespace-nowrap ${
                active
                  ? 'bg-charcoal text-cream-soft shadow-pill'
                  : 'text-charcoal hover:bg-yellow-soft'
              }`}
              style={!active ? { backgroundColor: tool.bg } : undefined}
            >
              <span className="font-mono opacity-75 mr-1.5">{tool.number}</span>
              {tool.shortTitle}
            </button>
          );
        })}
      </div>

      {renderTool()}
    </div>
  );
}
