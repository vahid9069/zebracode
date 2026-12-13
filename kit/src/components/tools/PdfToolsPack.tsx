'use client';

import React, { useState } from 'react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Trash2,
  Copy,
  Check,
  FileText,
  Images,
  Hash,
  ArrowUpDown,
} from 'lucide-react';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');
  pdfjs.GlobalWorkerOptions.workerSrc = `${basePath}/pdf.worker.min.mjs`;
  return pdfjs;
}

/* ========================= 1. PDF TO IMAGES ========================= */
export function PdfToImages({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [scale, setScale] = useState<number>(2);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pages, setPages] = useState<Array<{ page: number; url: string }>>([]);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);
    setPages([]);
    setZipUrl(null);
    try {
      const pdfjs = await loadPdfJs();
      const data = new Uint8Array(await file.arrayBuffer());
      const pdf = await pdfjs.getDocument({ data }).promise;
      const zip = new JSZip();
      const ext = format === 'image/png' ? 'png' : 'jpg';
      const base = file.name.replace(/\.pdf$/i, '');
      const rendered: Array<{ page: number; url: string }> = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
        const dataUrl = canvas.toDataURL(format, 0.92);
        rendered.push({ page: i, url: dataUrl });
        const base64 = dataUrl.split(',')[1];
        zip.file(`${base}-page-${i}.${ext}`, base64, { base64: true });
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      setPages(rendered);
      setZipUrl(URL.createObjectURL(zipBlob));
    } catch {
      setError(isEn ? 'Failed to render this PDF. It may be encrypted or unsupported.' : 'خطا در تبدیل این فایل PDF. ممکن است رمزدار یا خراب باشد.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
          <Upload className="w-8 h-8 text-blue-600 mb-2" />
          <span className="text-sm font-bold">{file ? file.name : isEn ? 'Select a PDF file' : 'یک فایل PDF انتخاب کنید'}</span>
          <input type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] || null); setPages([]); setZipUrl(null); }} className="hidden" />
        </label>

        {file && (
          <div className="flex flex-wrap items-center gap-3">
            <select value={format} onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png')} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
            </select>
            <select value={scale} onChange={(e) => setScale(Number(e.target.value))} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
              <option value={1.5}>{isEn ? 'Standard Quality (1.5x)' : 'کیفیت استاندارد (1.5x)'}</option>
              <option value={2}>{isEn ? 'High Quality (2x)' : 'کیفیت بالا (2x)'}</option>
              <option value={3}>{isEn ? 'Print Quality (3x)' : 'کیفیت چاپ (3x)'}</option>
            </select>
            <button type="button" onClick={handleConvert} disabled={isProcessing} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60">
              {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Images className="w-4 h-4" />}
              <span>{isProcessing ? (isEn ? 'Converting...' : 'در حال تبدیل...') : (isEn ? 'Convert Pages to Images' : 'تبدیل صفحات به عکس')}</span>
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {zipUrl && pages.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                {isEn ? `${pages.length} page(s) converted!` : `${pages.length} صفحه با موفقیت به عکس تبدیل شد!`}
              </span>
              <a href={zipUrl} download="pdf-images.zip" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download All (ZIP)' : 'دانلود همه (ZIP)'}</span>
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {pages.map((p) => (
                <div key={p.page} className="p-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Page ${p.page}`} className="w-full h-40 object-contain rounded-xl bg-white" />
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold">{isEn ? `Page ${p.page}` : `صفحه ${p.page}`}</span>
                    <a href={p.url} download={`page-${p.page}.${format === 'image/png' ? 'png' : 'jpg'}`} className="text-xs font-bold text-blue-600 hover:underline">
                      {isEn ? 'Save' : 'دانلود'}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================= 2. PDF PAGE NUMBERS ========================= */
export function PdfPageNumbers({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'top-center'>('bottom-center');
  const [startNum, setStartNum] = useState<number>(1);
  const [fontSize, setFontSize] = useState<number>(12);
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((page, i) => {
        const { width, height } = page.getSize();
        const label = `${startNum + i} / ${startNum + total - 1}`;
        const textWidth = font.widthOfTextAtSize(label, fontSize);
        const x = position === 'bottom-right' ? width - textWidth - 28 : (width - textWidth) / 2;
        const y = position === 'top-center' ? height - 28 : 20;
        page.drawText(label, { x, y, size: fontSize, font, color: rgb(0.25, 0.25, 0.25) });
      });

      const bytes = await doc.save();
      setDownloadUrl(URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })));
    } catch {
      setError(isEn ? 'Failed to add page numbers.' : 'خطا در افزودن شماره صفحه.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{file ? file.name : isEn ? 'Select a PDF to number pages' : 'فایل PDF برای شماره‌گذاری انتخاب کنید'}</span>
        <input type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] || null); setDownloadUrl(null); }} className="hidden" />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Position:' : 'موقعیت شماره:'}</label>
          <select value={position} onChange={(e) => setPosition(e.target.value as any)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
            <option value="bottom-center">{isEn ? 'Bottom Center' : 'پایین وسط'}</option>
            <option value="bottom-right">{isEn ? 'Bottom Right' : 'پایین راست'}</option>
            <option value="top-center">{isEn ? 'Top Center' : 'بالا وسط'}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Start Number:' : 'شروع از شماره:'}</label>
          <input type="number" min={1} value={startNum} onChange={(e) => setStartNum(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Font Size:' : 'اندازه فونت:'}</label>
          <input type="number" min={8} max={28} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
        </div>
      </div>

      <button type="button" onClick={handleApply} disabled={!file || isProcessing} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-50">
        {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Hash className="w-4 h-4" />}
        <span>{isEn ? 'Add Page Numbers' : 'درج شماره صفحات'}</span>
      </button>

      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
      {downloadUrl && file && (
        <a href={downloadUrl} download={`numbered-${file.name}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
          <Download className="w-4 h-4" />
          <span>{isEn ? 'Download Numbered PDF' : 'دانلود PDF شماره‌گذاری‌شده'}</span>
        </a>
      )}
    </div>
  );
}

/* ========================= 3. TEXT TO PDF ========================= */
export function TextToPdf({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [title, setTitle] = useState(isEn ? 'My Document' : 'سند متنی من');
  const [content, setContent] = useState(
    isEn
      ? 'Write or paste your text here. Click Generate PDF to create a clean A4 document in your browser.'
      : 'متن فارسی یا انگلیسی خود را اینجا بنویسید یا جای‌گذاری کنید. با یک کلیک خروجی PDF با کیفیت A4 دریافت کنید.'
  );
  const [dir, setDir] = useState<'rtl' | 'ltr'>(isEn ? 'ltr' : 'rtl');
  const [fontSize, setFontSize] = useState<number>(18);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleGenerate = async () => {
    setIsProcessing(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const pageW = 1240;
      const pageH = 1754;
      const margin = 90;
      const maxW = pageW - margin * 2;
      const lineH = Math.round(fontSize * 2.1);

      const canvas = document.createElement('canvas');
      canvas.width = pageW;
      canvas.height = pageH;
      const ctx = canvas.getContext('2d')!;
      ctx.font = `${fontSize * 1.6}px Tahoma, Arial, sans-serif`;

      // Word wrap lines
      const paragraphs = content.split('\n');
      const wrappedLines: string[] = [];
      for (const para of paragraphs) {
        if (!para.trim()) {
          wrappedLines.push('');
          continue;
        }
        const words = para.split(' ');
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxW && line) {
            wrappedLines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) wrappedLines.push(line);
      }

      const linesPerPage = Math.max(10, Math.floor((pageH - margin * 2 - 80) / lineH));
      for (let start = 0; start < Math.max(1, wrappedLines.length); start += linesPerPage) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageW, pageH);
        ctx.fillStyle = '#0f172a';
        ctx.direction = dir;
        ctx.textAlign = dir === 'rtl' ? 'right' : 'left';
        const x = dir === 'rtl' ? pageW - margin : margin;
        let y = margin + 40;

        if (start === 0 && title.trim()) {
          ctx.font = `bold ${fontSize * 2.2}px Tahoma, Arial, sans-serif`;
          ctx.fillText(title.trim(), x, y);
          y += lineH * 1.8;
        }

        ctx.font = `${fontSize * 1.6}px Tahoma, Arial, sans-serif`;
        const slice = wrappedLines.slice(start, start + linesPerPage);
        for (const l of slice) {
          ctx.fillText(l, x, y);
          y += lineH;
        }

        const pngBytes = await fetch(canvas.toDataURL('image/png')).then((r) => r.arrayBuffer());
        const img = await pdfDoc.embedPng(pngBytes);
        const page = pdfDoc.addPage([595.28, 841.89]);
        page.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
      }

      const bytes = await pdfDoc.save();
      setDownloadUrl(URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1">
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Document Title:' : 'عنوان سند:'}</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Direction:' : 'جهت متن:'}</label>
          <select value={dir} onChange={(e) => setDir(e.target.value as 'rtl' | 'ltr')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
            <option value="rtl">{isEn ? 'Right-to-Left (Persian/Arabic)' : 'راست‌چین (فارسی)'}</option>
            <option value="ltr">{isEn ? 'Left-to-Right (English)' : 'چپ‌چین (انگلیسی)'}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? `Font Size (${fontSize}):` : `اندازه متن (${fontSize}):`}</label>
          <input type="range" min={12} max={28} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full mt-2" />
        </div>
      </div>

      <textarea
        rows={9}
        dir={dir}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm leading-relaxed"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleGenerate} disabled={isProcessing} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">
          {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          <span>{isEn ? 'Generate PDF' : 'ساخت فایل PDF'}</span>
        </button>
        {downloadUrl && (
          <a href={downloadUrl} download="document.pdf" className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download PDF' : 'دانلود PDF'}</span>
          </a>
        )}
      </div>
    </div>
  );
}

/* ========================= 4. PDF REORDER ========================= */
export function PdfReorder({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    setFile(f);
    setOrder(Array.from({ length: doc.getPageCount() }, (_, i) => i));
    setDownloadUrl(null);
  };

  const move = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrder(next);
    setDownloadUrl(null);
  };

  const remove = (idx: number) => {
    if (order.length <= 1) return;
    setOrder(order.filter((_, i) => i !== idx));
    setDownloadUrl(null);
  };

  const handleSave = async () => {
    if (!file || order.length === 0) return;
    setIsProcessing(true);
    try {
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, order);
      pages.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      setDownloadUrl(URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{file ? file.name : isEn ? 'Select a PDF to reorder pages' : 'فایل PDF برای تغییر ترتیب صفحات انتخاب کنید'}</span>
        <input type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
      </label>

      {order.length > 0 && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button type="button" onClick={() => setOrder([...order].reverse())} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              {isEn ? 'Reverse Order' : 'معکوس کردن ترتیب صفحات'}
            </button>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {order.map((origIdx, pos) => (
              <div key={`${origIdx}-${pos}`} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold">
                  {isEn ? `Position #${pos + 1} — Original Page ${origIdx + 1}` : `جایگاه ${pos + 1} — صفحه اصلی ${origIdx + 1}`}
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => move(pos, -1)} disabled={pos === 0} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" onClick={() => move(pos, 1)} disabled={pos === order.length - 1} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" onClick={() => remove(pos)} disabled={order.length <= 1} className="p-1.5 rounded-lg text-rose-500 disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={handleSave} disabled={isProcessing} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold">
              <ArrowUpDown className="w-4 h-4" />
              <span>{isEn ? 'Save Reordered PDF' : 'ساخت PDF با ترتیب جدید'}</span>
            </button>
            {downloadUrl && file && (
              <a href={downloadUrl} download={`reordered-${file.name}`} className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download PDF' : 'دانلود PDF'}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================= 5. PDF TEXT EXTRACTOR ========================= */
export function PdfTextExtractor({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [extracted, setExtracted] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setIsProcessing(true);
    setError(null);
    setExtracted('');
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      const chunks: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const text = content.items.map((item: any) => item.str || '').join(' ');
        chunks.push(`--- ${isEn ? 'Page' : 'صفحه'} ${i} ---\n${text}`);
      }
      setExtracted(chunks.join('\n\n'));
    } catch {
      setError(isEn ? 'Could not extract text from this PDF.' : 'استخراج متن از این فایل PDF ممکن نشد.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(extracted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isProcessing ? (isEn ? 'Extracting text...' : 'در حال استخراج متن...') : (isEn ? 'Select a PDF to extract text' : 'فایل PDF را برای استخراج متن انتخاب کنید')}</span>
        <input type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
      </label>

      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

      {extracted && (
        <div className="space-y-2">
          <div className="flex justify-end">
            <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy All Text' : 'کپی تمام متن')}</span>
            </button>
          </div>
          <textarea rows={12} readOnly value={extracted} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed" />
        </div>
      )}
    </div>
  );
}
