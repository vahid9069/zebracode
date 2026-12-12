'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Stamp } from 'lucide-react';

interface ImageWatermarkProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

type Position = 'center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'tiled';

export function ImageWatermark({ locale = 'fa' }: ImageWatermarkProps) {
  const isEn = locale === 'en';
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('watermarked');
  const [text, setText] = useState<string>('@zebracode.ir');
  const [fontSize, setFontSize] = useState<number>(36);
  const [opacity, setOpacity] = useState<number>(0.45);
  const [color, setColor] = useState<string>('#ffffff');
  const [position, setPosition] = useState<Position>('bottom-right');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name.replace(/\.[^.]+$/, ''));
    setImageSrc(URL.createObjectURL(f));
  };

  const renderWatermark = (img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    if (!text.trim()) {
      setPreviewUrl(canvas.toDataURL('image/png'));
      return;
    }

    const scaledSize = Math.max(14, Math.round((fontSize / 1000) * Math.max(canvas.width, canvas.height)));
    ctx.font = `bold ${scaledSize}px sans-serif`;
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;

    const pad = Math.round(scaledSize * 0.9);
    if (position === 'tiled') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const stepX = Math.max(scaledSize * 6, 220);
      const stepY = Math.max(scaledSize * 4, 160);
      for (let y = stepY / 2; y < canvas.height + stepY; y += stepY) {
        for (let x = stepX / 2; x < canvas.width + stepX; x += stepX) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-Math.PI / 6);
          ctx.fillText(text, 0, 0);
          ctx.restore();
        }
      }
    } else if (position === 'center') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    } else if (position === 'bottom-right') {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(text, canvas.width - pad, canvas.height - pad);
    } else if (position === 'bottom-left') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(text, pad, canvas.height - pad);
    } else if (position === 'top-right') {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(text, canvas.width - pad, pad);
    } else if (position === 'top-left') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(text, pad, pad);
    }

    setPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
  };

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      renderWatermark(img);
    };
    img.src = imageSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  useEffect(() => {
    if (imgRef.current) renderWatermark(imgRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, fontSize, opacity, color, position]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30">
          <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {imageSrc ? (isEn ? 'Choose another image' : 'انتخاب عکس دیگر') : (isEn ? 'Select an image to watermark' : 'یک عکس برای درج واترمارک انتخاب کنید')}
          </span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>

        {imageSrc && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Watermark Text:' : 'متن واترمارک:'}
                </label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isEn ? 'Position:' : 'موقعیت:'}
                  </label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value as Position)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="bottom-right">{isEn ? 'Bottom Right' : 'پایین راست'}</option>
                    <option value="bottom-left">{isEn ? 'Bottom Left' : 'پایین چپ'}</option>
                    <option value="top-right">{isEn ? 'Top Right' : 'بالا راست'}</option>
                    <option value="top-left">{isEn ? 'Top Left' : 'بالا چپ'}</option>
                    <option value="center">{isEn ? 'Center' : 'مرکز'}</option>
                    <option value="tiled">{isEn ? 'Tiled Pattern' : 'تکرار مورب روی کل عکس'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isEn ? 'Color:' : 'رنگ متن:'}
                  </label>
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200 cursor-pointer" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                  {isEn ? `Size (${fontSize})` : `اندازه (${fontSize})`}
                </label>
                <input type="range" min={16} max={90} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                  {isEn ? `Opacity (${Math.round(opacity * 100)}%)` : `شفافیت (${Math.round(opacity * 100)}٪)`}
                </label>
                <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" />
              </div>

              {previewUrl && (
                <a
                  href={previewUrl}
                  download={`${fileName}-watermarked.jpg`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" />
                  <span>{isEn ? 'Download Watermarked Image' : 'دانلود عکس با واترمارک'}</span>
                </a>
              )}
            </div>

            <div className="flex items-center justify-center p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 min-h-64">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Watermarked preview" className="max-h-80 max-w-full rounded-xl shadow-md object-contain" />
              ) : (
                <Stamp className="w-10 h-10 text-slate-400" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
