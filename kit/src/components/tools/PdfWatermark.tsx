'use client';

import React, { useState } from 'react';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { Stamp, Upload, Download, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';

interface PdfWatermarkProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function PdfWatermark({ locale = 'fa' }: PdfWatermarkProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState<string>('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState<number>(48);
  const [opacity, setOpacity] = useState<number>(0.25);
  const [angle, setAngle] = useState<number>(45);
  const [colorHex, setColorHex] = useState<string>('#dc2626');
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16) / 255;
    const g = parseInt(clean.substring(2, 4), 16) / 255;
    const b = parseInt(clean.substring(4, 6), 16) / 255;
    return rgb(isNaN(r) ? 0.5 : r, isNaN(g) ? 0.5 : g, isNaN(b) ? 0.5 : b);
  };

  const handleApply = async () => {
    if (!file || !text.trim()) return;
    setIsProcessing(true);
    setError(null);
    setDownloadUrl(null);

    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const pages = doc.getPages();

      // Render watermark text onto a high-res transparent PNG canvas so Persian/Unicode works cleanly too!
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `bold ${Math.max(24, fontSize * 2)}px sans-serif`;
      ctx.fillStyle = colorHex;
      ctx.globalAlpha = opacity;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.trim(), canvas.width / 2, canvas.height / 2);

      const pngDataUrl = canvas.toDataURL('image/png');
      const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
      const pngImage = await doc.embedPng(pngBytes);

      for (const page of pages) {
        const { width, height } = page.getSize();
        const imgW = width * 0.75;
        const imgH = (imgW / canvas.width) * canvas.height;
        page.drawImage(pngImage, {
          x: (width - imgW) / 2,
          y: (height - imgH) / 2,
          width: imgW,
          height: imgH,
          rotate: degrees(angle),
        });
      }

      // Touch StandardFonts only to keep tree clean if needed
      void StandardFonts;
      void hexToRgb;

      const bytes = await doc.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      setDownloadUrl(URL.createObjectURL(blob));
    } catch {
      setError(isEn ? 'Failed to add watermark to this PDF.' : 'خطا در افزودن واترمارک روی فایل PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30">
          <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {file ? file.name : (isEn ? 'Select a PDF file to watermark' : 'یک فایل PDF برای افزودن واترمارک انتخاب کنید')}
          </span>
          <span className="text-xs text-slate-500 mt-1">
            {isEn ? 'Supports English, Persian & Unicode text' : 'پشتیبانی کامل از متن فارسی و انگلیسی'}
          </span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => { setFile(e.target.files?.[0] || null); setDownloadUrl(null); setError(null); }}
            className="hidden"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Watermark Text:' : 'متن واترمارک:'}
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => { setText(e.target.value); setDownloadUrl(null); }}
              placeholder={isEn ? 'CONFIDENTIAL' : 'محرمانه / کپی برابر اصل'}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? `Opacity (${Math.round(opacity * 100)}%):` : `شفافیت (${Math.round(opacity * 100)}٪):`}
            </label>
            <input
              type="range"
              min={0.05}
              max={0.9}
              step={0.05}
              value={opacity}
              onChange={(e) => { setOpacity(Number(e.target.value)); setDownloadUrl(null); }}
              className="w-full mt-2"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Color & Angle:' : 'رنگ و زاویه:'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={colorHex}
                onChange={(e) => { setColorHex(e.target.value); setDownloadUrl(null); }}
                className="w-10 h-10 rounded-xl border border-slate-200 cursor-pointer"
              />
              <input
                type="number"
                value={angle}
                min={-180}
                max={180}
                onChange={(e) => { setAngle(Number(e.target.value)); setDownloadUrl(null); }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? `Font Size (${fontSize}px):` : `اندازه متن (${fontSize}):`}
            </label>
            <input
              type="range"
              min={20}
              max={90}
              value={fontSize}
              onChange={(e) => { setFontSize(Number(e.target.value)); setDownloadUrl(null); }}
              className="w-full mt-2"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleApply}
          disabled={!file || !text.trim() || isProcessing}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-all disabled:opacity-50"
        >
          {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Stamp className="w-4 h-4" />}
          <span>{isEn ? 'Apply Watermark' : 'درج واترمارک روی PDF'}</span>
        </button>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {downloadUrl && file && (
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{isEn ? 'Watermarked PDF is ready!' : 'فایل PDF با واترمارک آماده دانلود است!'}</span>
            </div>
            <a
              href={downloadUrl}
              download={`watermarked-${file.name}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Download PDF' : 'دانلود PDF'}</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
