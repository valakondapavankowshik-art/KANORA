import React, { useEffect, useRef, useState } from 'react';
import { PenTool, Eraser, Trash2, Download, Sparkles } from 'lucide-react';

const COLORS = ['#202020', '#FF6330', '#9875C9', '#67B98B', '#4C93C4'];

export default function AIWhiteboard({ initialSteps = [] }) {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [color, setColor] = useState('#202020');
  const [eraser, setEraser] = useState(false);
  const [revealedCount, setRevealedCount] = useState(initialSteps.length);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cvs.width, cvs.height);
  }, []);

  const getPos = (e) => {
    const cvs = canvasRef.current;
    const rect = cvs.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * cvs.width,
      y: ((clientY - rect.top) / rect.height) * cvs.height,
    };
  };

  const startDraw = (e) => {
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  };

  const moveDraw = (e) => {
    if (!drawing) return;
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getPos(e);
    ctx.strokeStyle = eraser ? '#FFFFFF' : color;
    ctx.lineWidth = eraser ? 18 : 3;
    ctx.lineCap = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => setDrawing(false);

  const clearBoard = () => {
    const cvs = canvasRef.current;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cvs.width, cvs.height);
  };

  const downloadPng = () => {
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kanora_whiteboard.png';
    a.click();
  };

  return (
    <div className="editorial-card bg-cream-soft p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-display font-bold text-lg text-charcoal flex items-center gap-2">
          <PenTool className="w-5 h-5 text-orange" /> Interactive AI Whiteboard
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => { setColor(c); setEraser(false); }}
              className={`w-6 h-6 rounded-full border-2 ${color === c && !eraser ? 'border-charcoal scale-110' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
            />
          ))}
          <button type="button" onClick={() => setEraser((v) => !v)} className={`px-2.5 py-1 rounded-full border border-charcoal text-xs font-bold inline-flex items-center gap-1 ${eraser ? 'bg-charcoal text-cream-soft' : 'bg-white'}`}>
            <Eraser className="w-3.5 h-3.5" /> Eraser
          </button>
          <button type="button" onClick={clearBoard} className="px-2.5 py-1 rounded-full border border-charcoal bg-white text-xs font-bold inline-flex items-center gap-1">
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button type="button" onClick={downloadPng} className="px-2.5 py-1 rounded-full border border-charcoal bg-green-soft text-xs font-bold inline-flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={900}
        height={380}
        onMouseDown={startDraw}
        onMouseMove={moveDraw}
        onMouseUp={endDraw}
        onMouseLeave={endDraw}
        onTouchStart={startDraw}
        onTouchMove={moveDraw}
        onTouchEnd={endDraw}
        className="w-full h-[280px] sm:h-[360px] bg-white rounded-2xl border-[1.5px] border-charcoal cursor-crosshair touch-none"
      />

      {initialSteps.length > 0 && (
        <div className="space-y-2">
          <button type="button" onClick={() => setRevealedCount((c) => (c < initialSteps.length ? c + 1 : 1))} className="editorial-pill px-3 py-1 bg-yellow-soft text-xs font-bold inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Step Reveal ({revealedCount}/{initialSteps.length})
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {initialSteps.slice(0, revealedCount).map((s) => (
              <div key={s.step} className="p-2.5 rounded-xl bg-white border border-charcoal text-xs font-mono">
                <strong className="text-orange">Step {s.step}:</strong> {s.detail}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
