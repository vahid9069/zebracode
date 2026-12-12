'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Crop, Upload, Download } from 'lucide-react';

interface ImageCropProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

const PRESETS = [
  { id: '1:1', labelFa: 'مربع ۱:۱ (اینستاگرام)', labelEn: 'Square 1:1', ratio: 1 },
  { id: '3:4', labelFa: 'پرسنلی ۳×۴', labelEn: 'ID Photo 3:4', ratio: 3 / 4 },
  { id: '4:5', labelFa: 'پست اینستاگرام ۴:۵', labelEn: 'Portrait 4:5', ratio: 4 / 5 },
  { id: '16:9', labelFa: 'عریض ۱۶:۹ (یوتیوب)', labelEn: 'Widescreen 16:9', ratio: 16 / 9 },
  { id: '9:16', labelFa: 'استوری ۹:۱۶', labelEn: 'Story 9:16', ratio: 9 / 16 },
];

export function ImageCrop({ locale = 'fa' }: ImageCropProps) {
  const isEn = locale === 'en';
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('cropped');
  const [ratioId, setRatioId] = useState<string>('1:1');
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/jpeg');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const activePreset = PRESETS.find((p) => p.id === ratioId) || PRESETS[0];

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name.replace(/\.[^.]+$/, ''));
    const url = URL.createObjectURL(f);
    setImageSrc(url);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      renderCrop(img);
    };
    img.src = imageSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  const renderCrop = (img: HTMLImageElement) => {
    const targetRatio = activePreset.ratio;
    const srcRatio = img.naturalWidth / img.naturalHeight;

    let baseW = img.naturalWidth;
    let baseH = img.naturalHeight;
    if (srcRatio > targetRatio) {
      baseW = img.naturalHeight * targetRatio;
    } else {
      baseH = img.naturalWidth / targetRatio;
    }

    const cropW = baseW / zoom;
    const cropH = baseH / zoom;
    const maxShiftX = Math.max(0, (img.naturalWidth - cropW) / 2);
    const maxShiftY = Math.max(0, (img.naturalHeight - cropH) / 2);
    const sx = (img.naturalWidth - cropW) / 2 + (offsetX / 100) * maxShiftX;
    const sy = (img.naturalHeight - cropH) / 2 + (offsetY / 100) * maxShiftY;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(cropW);
    canvas.height = Math.round(cropH);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
    setPreviewUrl(canvas.toDataURL(format, 0.92));
  };

  useEffect(() => {
    if (imgRef.current) renderCrop(imgRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratioId, zoom, offsetX, offsetY, format]);

  const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30">
          <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {imageSrc ? (isEn ? 'Choose another image' : 'انتخاب عکس دیگر') : (isEn ? 'Select an image to crop' : 'یک تصویر برای برش انتخاب کنید')}
          </span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>

        {imageSrc && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
                  {isEn ? 'Aspect Ratio Preset:' : 'نسبت برش آماده:'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setRatioId(p.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        ratioId === p.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isEn ? p.labelEn : p.labelFa}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                    {isEn ? `Zoom (${zoom.toFixed(2)}x)` : `بزرگ‌نمایی (${zoom.toFixed(2)}x)`}
                  </label>
                  <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                    {isEn ? 'Horizontal Position' : 'جابجایی افقی'}
                  </label>
                  <input type="range" min={-100} max={100} value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} className="w-full" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                    {isEn ? 'Vertical Position' : 'جابجایی عمودی'}
                  </label>
                  <input type="range" min={-100} max={100} value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="w-full" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                  <option value="image/webp">WebP</option>
                </select>

                {previewUrl && (
                  <a
                    href={previewUrl}
                    download={`${fileName}-${ratioId.replace(':', 'x')}.${ext}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isEn ? 'Download Cropped Image' : 'دانلود عکس برش‌خورده'}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 min-h-64">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Cropped preview" className="max-h-80 max-w-full rounded-xl shadow-md object-contain" />
              ) : (
                <Crop className="w-10 h-10 text-slate-400" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
