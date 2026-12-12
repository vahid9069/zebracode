'use client';

import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { Scissors, Upload, Download, FileText, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';

interface PdfSplitProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

function parsePageRanges(input: string, maxPages: number): number[] {
  const pages = new Set<number>();
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Math.max(1, parseInt(startStr, 10));
      const end = Math.min(maxPages, parseInt(endStr, 10));
      if (!isNaN(start) && !isNaN(end) && start <= end) {
        for (let i = start; i <= end; i++) pages.add(i);
      }
    } else {
      const num = parseInt(part, 10);
      if (!isNaN(num) && num >= 1 && num <= maxPages) pages.add(num);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export function PdfSplit({ locale = 'fa' }: PdfSplitProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<'range' | 'all'>('range');
  const [rangeText, setRangeText] = useState<string>('1-2');
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState<string>('extracted-pages.pdf');
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError(null);
    setDownloadUrl(null);
    try {
      const buf = await selected.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setFile(selected);
      setPageCount(count);
      setRangeText(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setError(isEn ? 'Could not read this PDF file. It may be encrypted or corrupted.' : 'خواندن این فایل PDF ممکن نشد. احتمالاً رمزگذاری یا خراب است.');
    }
  };

  const handleSplit = async () => {
    if (!file || pageCount === 0) return;
    setIsProcessing(true);
    setError(null);
    setDownloadUrl(null);

    try {
      const buf = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const baseName = file.name.replace(/\.pdf$/i, '');

      if (mode === 'range') {
        const selectedPages = parsePageRanges(rangeText, pageCount);
        if (selectedPages.length === 0) {
          setError(isEn ? `Please enter valid page numbers between 1 and ${pageCount}.` : `لطفاً شماره صفحات معتبر بین ۱ تا ${pageCount} وارد کنید.`);
          setIsProcessing(false);
          return;
        }
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, selectedPages.map((p) => p - 1));
        copied.forEach((p) => outDoc.addPage(p));
        const bytes = await outDoc.save();
        const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
        setDownloadUrl(URL.createObjectURL(blob));
        setDownloadName(`${baseName}-pages.pdf`);
      } else {
        const zip = new JSZip();
        for (let i = 0; i < pageCount; i++) {
          const single = await PDFDocument.create();
          const [page] = await single.copyPages(srcDoc, [i]);
          single.addPage(page);
          const bytes = await single.save();
          zip.file(`${baseName}-page-${i + 1}.pdf`, bytes);
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setDownloadUrl(URL.createObjectURL(zipBlob));
        setDownloadName(`${baseName}-all-pages.zip`);
      }
    } catch {
      setError(isEn ? 'Failed to split PDF. Try another file.' : 'خطا در جداسازی صفحات PDF. فایل دیگری امتحان کنید.');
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
            {file ? file.name : (isEn ? 'Select a PDF file to split' : 'یک فایل PDF برای جداسازی انتخاب کنید')}
          </span>
          <span className="text-xs text-slate-500 mt-1">
            {file
              ? (isEn ? `${pageCount} pages detected` : `${pageCount.toLocaleString('fa-IR')} صفحه شناسایی شد`)
              : (isEn ? '100% local in browser — no upload' : 'پردازش ۱۰۰٪ در مرورگر — بدون آپلود به سرور')}
          </span>
          <input type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
        </label>

        {file && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setMode('range'); setDownloadUrl(null); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                  mode === 'range'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {isEn ? 'Extract Custom Page Range (1 PDF)' : 'استخراج صفحات دلخواه (یک PDF)'}
              </button>
              <button
                type="button"
                onClick={() => { setMode('all'); setDownloadUrl(null); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                  mode === 'all'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {isEn ? 'Split Every Page Separately (ZIP)' : 'جدا کردن تک‌تک صفحات (فایل ZIP)'}
              </button>
            </div>

            {mode === 'range' && (
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? `Pages to extract (e.g. 1-3, 5, 7-${pageCount}):` : `شماره صفحات مورد نظر (مثلاً 1-3, 5):`}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={rangeText}
                  onChange={(e) => { setRangeText(e.target.value); setDownloadUrl(null); }}
                  placeholder="1-3, 5, 8"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold text-slate-800 dark:text-slate-100"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleSplit}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-all disabled:opacity-60"
            >
              {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
              <span>{isProcessing ? (isEn ? 'Splitting...' : 'در حال جداسازی...') : (isEn ? 'Split PDF Now' : 'جداسازی صفحات PDF')}</span>
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {downloadUrl && (
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{isEn ? 'Your split document is ready!' : 'فایل جداشده آماده دانلود است!'}</span>
            </div>
            <a
              href={downloadUrl}
              download={downloadName}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? `Download ${downloadName}` : `دانلود (${downloadName})`}</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
