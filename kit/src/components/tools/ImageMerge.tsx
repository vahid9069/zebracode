'use client';

import React, { useState, useEffect } from 'react';
import { Upload, Download, Trash2, ArrowUp, ArrowDown, Columns2, Rows2 } from 'lucide-react';

interface ImageMergeProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

interface ImgEntry {
  id: string;
  name: string;
  url: string;
  img: HTMLImageElement;
}

export function ImageMerge({ locale = 'fa' }: ImageMergeProps) {
  const isEn = locale === 'en';
  const [images, setImages] = useState<ImgEntry[]>([]);
  const [direction, setDirection] = useState<'vertical' | 'horizontal'>('vertical');
  const [gap, setGap] = useState<number>(16);
  const [padding, setPadding] = useState<number>(20);
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [matchSize, setMatchSize] = useState<boolean>(true);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const loaded: ImgEntry[] = [];
    for (const f of Array.from(files)) {
      if (!f.type.startsWith('image/')) continue;
      const url = URL.createObjectURL(f);
      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = url;
      });
      if (img) {
        loaded.push({
          id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name,
          url,
          img,
        });
      }
    }
    setImages((prev) => [...prev, ...loaded]);
    e.target.value = '';
  };

  const move = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[idx], next[target]] = [next[target], next[idx]];
    setImages(next);
  };

  const remove = (id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
  };

  useEffect(() => {
    if (images.length === 0) {
      setPreviewUrl(null);
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (direction === 'vertical') {
      const targetW = matchSize
        ? Math.min(1800, Math.max(...images.map((i) => i.img.naturalWidth)))
        : Math.max(...images.map((i) => i.img.naturalWidth));

      const dims = images.map(({ img }) => {
        if (matchSize) {
          const scale = targetW / img.naturalWidth;
          return { w: targetW, h: Math.round(img.naturalHeight * scale) };
        }
        return { w: img.naturalWidth, h: img.naturalHeight };
      });

      const totalH = dims.reduce((sum, d) => sum + d.h, 0) + gap * (images.length - 1) + padding * 2;
      canvas.width = targetW + padding * 2;
      canvas.height = totalH;

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let y = padding;
      images.forEach(({ img }, idx) => {
        const { w, h } = dims[idx];
        const x = padding + Math.round((targetW - w) / 2);
        ctx.drawImage(img, x, y, w, h);
        y += h + gap;
      });
    } else {
      const targetH = matchSize
        ? Math.min(1400, Math.max(...images.map((i) => i.img.naturalHeight)))
        : Math.max(...images.map((i) => i.img.naturalHeight));

      const dims = images.map(({ img }) => {
        if (matchSize) {
          const scale = targetH / img.naturalHeight;
          return { w: Math.round(img.naturalWidth * scale), h: targetH };
        }
        return { w: img.naturalWidth, h: img.naturalHeight };
      });

      const totalW = dims.reduce((sum, d) => sum + d.w, 0) + gap * (images.length - 1) + padding * 2;
      canvas.width = totalW;
      canvas.height = targetH + padding * 2;

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let x = padding;
      images.forEach(({ img }, idx) => {
        const { w, h } = dims[idx];
        const y = padding + Math.round((targetH - h) / 2);
        ctx.drawImage(img, x, y, w, h);
        x += w + gap;
      });
    }

    setPreviewUrl(canvas.toDataURL(format, 0.92));
  }, [images, direction, gap, padding, bgColor, matchSize, format]);

  const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30">
          <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {isEn ? 'Select 2 or more images to merge (e.g. front & back ID card)' : 'دو یا چند عکس انتخاب کنید (مثلاً پشت و روی کارت ملی)'}
          </span>
          <span className="text-xs text-slate-500 mt-1">
            {isEn ? 'JPG, PNG, WebP — 100% private in browser' : 'پشتیبانی از JPG، PNG و WebP — پردازش کاملاً محلی'}
          </span>
          <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
        </label>

        {images.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-4">
              {/* Direction */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDirection('vertical')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border ${
                    direction === 'vertical' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Rows2 className="w-4 h-4" />
                  <span>{isEn ? 'Vertical (Top/Bottom)' : 'عمودی (زیر هم)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('horizontal')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border ${
                    direction === 'horizontal' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Columns2 className="w-4 h-4" />
                  <span>{isEn ? 'Horizontal (Side by Side)' : 'افقی (کنار هم)'}</span>
                </button>
              </div>

              {/* Options */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    {isEn ? `Gap (${gap}px)` : `فاصله بین عکس‌ها (${gap}px)`}
                  </label>
                  <input type="range" min={0} max={80} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    {isEn ? `Padding (${padding}px)` : `حاشیه دور (${padding}px)`}
                  </label>
                  <input type="range" min={0} max={80} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Background' : 'رنگ پس‌زمینه'}</label>
                  <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200 cursor-pointer" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Format' : 'فرمت خروجی'}</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={matchSize} onChange={(e) => setMatchSize(e.target.checked)} className="rounded text-blue-600" />
                <span>{isEn ? 'Auto-match width/height cleanly' : 'هم‌اندازه‌سازی خودکار عرض/ارتفاع عکس‌ها'}</span>
              </label>

              {/* Image list */}
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {images.map((item, idx) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt={item.name} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <span className="text-xs font-semibold truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => move(idx, 1)} disabled={idx === images.length - 1} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => remove(item.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {previewUrl && (
                <a
                  href={previewUrl}
                  download={`merged-image.${ext}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>{isEn ? 'Download Merged Image' : 'دانلود تصویر ادغام‌شده'}</span>
                </a>
              )}
            </div>

            <div className="lg:col-span-7 p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-center min-h-72">
              {previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Merged preview" className="max-h-[28rem] max-w-full rounded-xl shadow-md object-contain" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
