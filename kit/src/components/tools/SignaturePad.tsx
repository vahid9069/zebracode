'use client';

import React, { useState, useRef, useEffect } from 'react';
import { PenTool, Download, Trash2, Undo2 } from 'lucide-react';

interface SignaturePadProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

interface Stroke {
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

export function SignaturePad({ locale = 'fa' }: SignaturePadProps) {
  const isEn = locale === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  const [penColor, setPenColor] = useState<string>('#0f172a');
  const [penWidth, setPenWidth] = useState<number>(3);
  const [transparentBg, setTransparentBg] = useState<boolean>(true);

  const redraw = (allStrokes: Stroke[], active: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!transparentBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const list = active ? [...allStrokes, active] : allStrokes;
    for (const s of list) {
      if (s.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
    }
  };

  useEffect(() => {
    redraw(strokes, currentStroke);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, currentStroke, transparentBg]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPos(e);
    setCurrentStroke({ color: penColor, width: penWidth, points: [pt, pt] });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStroke) return;
    const pt = getPos(e);
    setCurrentStroke((prev) => (prev ? { ...prev, points: [...prev.points, pt] } : null));
  };

  const onPointerUp = () => {
    if (!currentStroke) return;
    setStrokes((prev) => [...prev, currentStroke]);
    setCurrentStroke(null);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `signature-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              {['#0f172a', '#1d4ed8', '#dc2626', '#047857'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPenColor(c)}
                  className={`w-7 h-7 rounded-full border-2 ${penColor === c ? 'border-blue-500 scale-110' : 'border-slate-200'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="w-7 h-7 rounded-lg cursor-pointer" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">{isEn ? 'Thickness:' : 'ضخامت:'}</span>
              <input type="range" min={1} max={10} value={penWidth} onChange={(e) => setPenWidth(Number(e.target.value))} className="w-24" />
            </div>

            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={transparentBg} onChange={(e) => setTransparentBg(e.target.checked)} className="rounded text-blue-600" />
              <span>{isEn ? 'Transparent PNG' : 'پس‌زمینه شفاف (PNG)'}</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Undo' : 'بازگشت'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 text-xs font-bold disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Clear' : 'پاک کردن'}</span>
            </button>
          </div>
        </div>

        <div className="relative rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 overflow-hidden bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-white">
          <canvas
            ref={canvasRef}
            width={900}
            height={320}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="w-full h-64 sm:h-80 touch-none cursor-crosshair block"
          />
          {strokes.length === 0 && !currentStroke && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-xs gap-1.5">
              <PenTool className="w-6 h-6 opacity-60" />
              <span>{isEn ? 'Draw your signature here with mouse or finger' : 'امضای خود را با موس یا انگشت اینجا بکشید'}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={strokes.length === 0}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm disabled:opacity-40"
        >
          <Download className="w-4 h-4" />
          <span>{isEn ? 'Download Signature (PNG)' : 'دانلود تصویر امضا (PNG)'}</span>
        </button>
      </div>
    </div>
  );
}
