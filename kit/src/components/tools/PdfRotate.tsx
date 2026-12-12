'use client';

import React, { useState } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import { RotateCw, Trash2, Upload, Download, RefreshCw, AlertCircle, CheckCircle2, Undo2 } from 'lucide-react';

interface PdfRotateProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

interface PageState {
  index: number;
  rotation: number;
  removed: boolean;
}

export function PdfRotate({ locale = 'fa' }: PdfRotateProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageState[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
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
      setPages(Array.from({ length: count }, (_, i) => ({ index: i, rotation: 0, removed: false })));
    } catch {
      setError(isEn ? 'Failed to load PDF file.' : 'خطا در بارگذاری فایل PDF.');
    }
  };

  const rotateAll = (delta: number) => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + delta + 360) % 360 })));
    setDownloadUrl(null);
  };

  const rotateOne = (idx: number) => {
    setPages((prev) => prev.map((p) => (p.index === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p)));
    setDownloadUrl(null);
  };

  const toggleRemove = (idx: number) => {
    setPages((prev) => prev.map((p) => (p.index === idx ? { ...p, removed: !p.removed } : p)));
    setDownloadUrl(null);
  };

  const handleExport = async () => {
    if (!file) return;
    const kept = pages.filter((p) => !p.removed);
    if (kept.length === 0) {
      setError(isEn ? 'At least one page must remain in the document.' : 'حداقل یک صفحه باید در سند باقی بماند.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(srcDoc, kept.map((p) => p.index));
      copied.forEach((page, i) => {
        const extraRot = kept[i].rotation;
        if (extraRot !== 0) {
          const current = page.getRotation().angle;
          page.setRotation(degrees((current + extraRot) % 360));
        }
        outDoc.addPage(page);
      });
      const bytes = await outDoc.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      setDownloadUrl(URL.createObjectURL(blob));
    } catch {
      setError(isEn ? 'Could not export modified PDF.' : 'خطا در ساخت فایل PDF جدید.');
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
            {file ? file.name : (isEn ? 'Select a PDF to rotate or delete pages' : 'فایل PDF را برای چرخش یا حذف صفحات انتخاب کنید')}
          </span>
          <input type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
        </label>

        {pages.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => rotateAll(90)} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition-colors">
                {isEn ? 'Rotate All +90°' : 'چرخش همه ۹۰+ درجه'}
              </button>
              <button type="button" onClick={() => rotateAll(180)} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition-colors">
                {isEn ? 'Rotate All 180°' : 'چرخش همه ۱۸۰ درجه'}
              </button>
              <button type="button" onClick={() => rotateAll(270)} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition-colors">
                {isEn ? 'Rotate All -90°' : 'چرخش همه ۹۰- درجه'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-96 overflow-y-auto p-1">
              {pages.map((p) => (
                <div
                  key={p.index}
                  className={`p-3 rounded-2xl border text-center space-y-2 transition-all ${
                    p.removed
                      ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900 opacity-60'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {isEn ? `Page ${p.index + 1}` : `صفحه ${(p.index + 1).toLocaleString('fa-IR')}`}
                  </div>
                  <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                    {p.rotation}°
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => rotateOne(p.index)}
                      disabled={p.removed}
                      title={isEn ? 'Rotate 90°' : 'چرخش ۹۰ درجه'}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:text-blue-600 disabled:opacity-40"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRemove(p.index)}
                      title={p.removed ? (isEn ? 'Restore' : 'بازگردانی') : (isEn ? 'Delete page' : 'حذف صفحه')}
                      className={`p-1.5 rounded-lg border ${
                        p.removed
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-600'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:text-rose-600'
                      }`}
                    >
                      {p.removed ? <Undo2 className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-all disabled:opacity-60"
            >
              {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
              <span>{isEn ? 'Apply Changes & Build PDF' : 'اعمال تغییرات و ساخت PDF'}</span>
            </button>
          </div>
        )}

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
              <span>{isEn ? 'Modified PDF is ready!' : 'فایل PDF اصلاح‌شده آماده دانلود است!'}</span>
            </div>
            <a
              href={downloadUrl}
              download={`edited-${file.name}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Download PDF' : 'دانلود فایل PDF'}</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
