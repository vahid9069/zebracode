'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  ShieldCheck,
  Video,
  Camera,
  Square,
  Circle,
  Film,
  Sparkles,
} from 'lucide-react';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

/* ========================= 1. ID PHOTO SHEET ========================= */
export function IdPhotoSheet({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [paper, setPaper] = useState<'10x15' | 'a4'>('10x15');
  const [photoType, setPhotoType] = useState<'3x4' | '4x6'>('3x4');
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => {
      // 300 DPI dimensions
      const paperW = paper === '10x15' ? 1772 : 2480;
      const paperH = paper === '10x15' ? 1181 : 3508;
      const cellW = photoType === '3x4' ? 354 : 472;
      const cellH = photoType === '3x4' ? 472 : 709;
      const gap = 36;

      const cols = Math.floor((paperW - gap) / (cellW + gap));
      const rows = Math.floor((paperH - gap) / (cellH + gap));
      const startX = Math.round((paperW - (cols * cellW + (cols - 1) * gap)) / 2);
      const startY = Math.round((paperH - (rows * cellH + (rows - 1) * gap)) / 2);

      const canvas = document.createElement('canvas');
      canvas.width = paperW;
      canvas.height = paperH;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, paperW, paperH);

      // Center-crop source to match cell aspect ratio
      const targetRatio = cellW / cellH;
      const srcRatio = img.naturalWidth / img.naturalHeight;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (srcRatio > targetRatio) {
        sw = img.naturalHeight * targetRatio;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / targetRatio;
        sy = (img.naturalHeight - sh) / 2;
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * (cellW + gap);
          const y = startY + r * (cellH + gap);
          ctx.drawImage(img, sx, sy, sw, sh, x, y, cellW, cellH);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cellW, cellH);
        }
      }
      setSheetUrl(canvas.toDataURL('image/jpeg', 0.94));
    };
    img.src = imgSrc;
  }, [imgSrc, paper, photoType]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Upload your portrait photo' : 'عکس پرسنلی خود را انتخاب کنید'}</span>
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setImgSrc(URL.createObjectURL(f)); }} className="hidden" />
      </label>

      <div className="flex flex-wrap gap-3">
        <select value={photoType} onChange={(e) => setPhotoType(e.target.value as any)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="3x4">{isEn ? '3×4 cm ID Photo' : 'عکس پرسنلی ۳×۴ سانتی‌متر'}</option>
          <option value="4x6">{isEn ? '4×6 cm Passport Photo' : 'عکس گذرنامه ۴×۶ سانتی‌متر'}</option>
        </select>
        <select value={paper} onChange={(e) => setPaper(e.target.value as any)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="10x15">{isEn ? '10×15 cm Photo Paper (300 DPI)' : 'کاغذ عکس ۱۰×۱۵ (۳۰۰ DPI)'}</option>
          <option value="a4">{isEn ? 'A4 Paper Sheet (300 DPI)' : 'کاغذ A4 کامل (۳۰۰ DPI)'}</option>
        </select>
        {sheetUrl && (
          <a href={sheetUrl} download={`id-photo-${photoType}-${paper}.jpg`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Printable Sheet' : 'دانلود فایل آماده چاپ'}</span>
          </a>
        )}
      </div>

      {sheetUrl && (
        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sheetUrl} alt="ID photo print sheet" className="max-h-96 rounded-xl shadow-md object-contain" />
        </div>
      )}
    </div>
  );
}

/* ========================= 2. IMAGE EXIF REMOVER ========================= */
export function ImageExifRemover({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [info, setInfo] = useState<{ name: string; origSize: number; cleanSize: number; w: number; h: number } | null>(null);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          setCleanUrl(URL.createObjectURL(blob));
          setInfo({ name: f.name, origSize: f.size, cleanSize: blob.size, w: img.naturalWidth, h: img.naturalHeight });
          URL.revokeObjectURL(url);
        },
        f.type === 'image/png' ? 'image/png' : 'image/jpeg',
        0.95
      );
    };
    img.src = url;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30 text-center">
        <ShieldCheck className="w-8 h-8 text-emerald-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Select a photo to strip all EXIF, GPS & camera metadata' : 'عکس را انتخاب کنید تا تمام اطلاعات EXIF، لوکیشن GPS و مدل دوربین پاک شود'}</span>
        <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
      </label>

      {info && cleanUrl && (
        <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              {isEn ? 'All EXIF / GPS / Camera metadata stripped!' : 'تمامی متادیتا، موقعیت GPS و اطلاعات دوربین با موفقیت حذف شد!'}
            </div>
            <div className="text-slate-600 dark:text-slate-400 font-mono">
              {info.w}×{info.h}px • {(info.origSize / 1024).toFixed(1)} KB → {(info.cleanSize / 1024).toFixed(1)} KB
            </div>
          </div>
          <a href={cleanUrl} download={`clean-${info.name}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Clean Photo' : 'دانلود عکس پاک‌سازی‌شده'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 3. IMAGE FILTERS ========================= */
export function ImageFilters({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const render = (img: HTMLImageElement) => {
    const rad = (rotate * Math.PI) / 180;
    const swap = rotate % 180 !== 0;
    const w = swap ? img.naturalHeight : img.naturalWidth;
    const h = swap ? img.naturalWidth : img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%)`;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(rad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    setOutUrl(canvas.toDataURL('image/jpeg', 0.92));
  };

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => { imgRef.current = img; render(img); };
    img.src = imgSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgSrc]);

  useEffect(() => {
    if (imgRef.current) render(imgRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brightness, contrast, saturate, grayscale, rotate, flipH, flipV]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-7 h-7 text-blue-600 mb-1.5" />
        <span className="text-sm font-bold">{isEn ? 'Select an image to edit' : 'عکس را برای ویرایش و فیلتر انتخاب کنید'}</span>
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setImgSrc(URL.createObjectURL(f)); }} className="hidden" />
      </label>

      {imgSrc && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setRotate((r) => (r + 90) % 360)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"><RotateCw className="w-3.5 h-3.5" />{isEn ? 'Rotate 90°' : 'چرخش ۹۰°'}</button>
              <button type="button" onClick={() => setFlipH((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"><FlipHorizontal2 className="w-3.5 h-3.5" />{isEn ? 'Flip H' : 'آینه افقی'}</button>
              <button type="button" onClick={() => setFlipV((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"><FlipVertical2 className="w-3.5 h-3.5" />{isEn ? 'Flip V' : 'آینه عمودی'}</button>
            </div>
            {[
              { label: isEn ? `Brightness (${brightness}%)` : `روشنایی (${brightness}٪)`, val: brightness, set: setBrightness, min: 30, max: 200 },
              { label: isEn ? `Contrast (${contrast}%)` : `کنتراست (${contrast}٪)`, val: contrast, set: setContrast, min: 30, max: 200 },
              { label: isEn ? `Saturation (${saturate}%)` : `اشباع رنگ (${saturate}٪)`, val: saturate, set: setSaturate, min: 0, max: 200 },
              { label: isEn ? `Grayscale (${grayscale}%)` : `سیاه و سفید (${grayscale}٪)`, val: grayscale, set: setGrayscale, min: 0, max: 100 },
            ].map((ctrl) => (
              <div key={ctrl.label}>
                <label className="block text-xs font-bold text-slate-500">{ctrl.label}</label>
                <input type="range" min={ctrl.min} max={ctrl.max} value={ctrl.val} onChange={(e) => ctrl.set(Number(e.target.value))} className="w-full" />
              </div>
            ))}
            {outUrl && (
              <a href={outUrl} download="edited-photo.jpg" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download Edited Photo' : 'دانلود عکس ویرایش‌شده'}</span>
              </a>
            )}
          </div>
          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {outUrl && <img src={outUrl} alt="Filtered" className="max-h-80 rounded-xl shadow-md object-contain" />}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================= 4. IMAGE EFFECTS ========================= */
export function ImageEffects({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [effect, setEffect] = useState<'pixel' | 'sepia' | 'invert' | 'sketch'>('pixel');
  const [intensity, setIntensity] = useState(12);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const render = (img: HTMLImageElement) => {
    const w = Math.min(1200, img.naturalWidth);
    const h = Math.round((w / img.naturalWidth) * img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    if (effect === 'pixel') {
      const block = Math.max(4, intensity);
      const sw = Math.max(1, Math.floor(w / block));
      const sh = Math.max(1, Math.floor(h / block));
      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      tmp.getContext('2d')!.drawImage(img, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, sw, sh, 0, 0, w, h);
    } else if (effect === 'sepia') {
      ctx.filter = 'sepia(100%) contrast(110%)';
      ctx.drawImage(img, 0, 0, w, h);
    } else if (effect === 'invert') {
      ctx.filter = 'invert(100%)';
      ctx.drawImage(img, 0, 0, w, h);
    } else {
      ctx.filter = 'grayscale(100%) contrast(260%) brightness(115%)';
      ctx.drawImage(img, 0, 0, w, h);
    }
    setOutUrl(canvas.toDataURL('image/png'));
  };

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => { imgRef.current = img; render(img); };
    img.src = imgSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgSrc]);

  useEffect(() => {
    if (imgRef.current) render(imgRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effect, intensity]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Sparkles className="w-7 h-7 text-blue-600 mb-1.5" />
        <span className="text-sm font-bold">{isEn ? 'Select an image to apply creative effects' : 'عکس را برای اعمال افکت هنری انتخاب کنید'}</span>
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setImgSrc(URL.createObjectURL(f)); }} className="hidden" />
      </label>

      {imgSrc && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'pixel' as const, fa: 'پیکسلی (Pixel Art)', en: 'Pixel Art' },
              { id: 'sketch' as const, fa: 'طراحی خطی (Sketch)', en: 'High-Contrast Sketch' },
              { id: 'sepia' as const, fa: 'قدیمی (Sepia)', en: 'Vintage Sepia' },
              { id: 'invert' as const, fa: 'نگاتیو (Invert)', en: 'Negative Invert' },
            ].map((e) => (
              <button key={e.id} type="button" onClick={() => setEffect(e.id)} className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${effect === e.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                {isEn ? e.en : e.fa}
              </button>
            ))}
          </div>
          {effect === 'pixel' && (
            <div className="max-w-xs">
              <label className="block text-xs font-bold text-slate-500">{isEn ? `Pixel Size (${intensity}px)` : `اندازه پیکسل (${intensity}px)`}</label>
              <input type="range" min={4} max={40} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full" />
            </div>
          )}
          {outUrl && (
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={outUrl} alt="Effect preview" className="max-h-96 rounded-2xl shadow-md mx-auto" />
              <div className="text-center">
                <a href={outUrl} download={`effect-${effect}.png`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
                  <Download className="w-4 h-4" />
                  <span>{isEn ? 'Download Result' : 'دانلود خروجی'}</span>
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ========================= 5. PHOTO COLLAGE ========================= */
export function PhotoCollage({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [imgs, setImgs] = useState<HTMLImageElement[]>([]);
  const [grid, setGrid] = useState<2 | 3>(2);
  const [gap, setGap] = useState(12);
  const [outUrl, setOutUrl] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 9);
    const loaded: HTMLImageElement[] = [];
    for (const f of files) {
      const img = await new Promise<HTMLImageElement | null>((res) => {
        const el = new Image();
        el.onload = () => res(el);
        el.onerror = () => res(null);
        el.src = URL.createObjectURL(f);
      });
      if (img) loaded.push(img);
    }
    setImgs(loaded);
  };

  useEffect(() => {
    if (imgs.length === 0) return;
    const size = 1080;
    const cell = Math.floor((size - gap * (grid + 1)) / grid);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < grid * grid; i++) {
      const img = imgs[i % imgs.length];
      const r = Math.floor(i / grid);
      const c = i % grid;
      const x = gap + c * (cell + gap);
      const y = gap + r * (cell + gap);
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - s) / 2;
      const sy = (img.naturalHeight - s) / 2;
      ctx.drawImage(img, sx, sy, s, s, x, y, cell, cell);
    }
    setOutUrl(canvas.toDataURL('image/jpeg', 0.92));
  }, [imgs, grid, gap]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Select 2 to 9 photos for your collage' : 'بین ۲ تا ۹ عکس برای ساخت کلاژ انتخاب کنید'}</span>
        <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
      </label>

      {imgs.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setGrid(2)} className={`px-4 py-2 rounded-xl text-xs font-bold border ${grid === 2 ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>2×2</button>
            <button type="button" onClick={() => setGrid(3)} className={`px-4 py-2 rounded-xl text-xs font-bold border ${grid === 3 ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>3×3</button>
            <input type="range" min={0} max={32} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-32" />
            {outUrl && (
              <a href={outUrl} download={`collage-${grid}x${grid}.jpg`} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download Collage' : 'دانلود کلاژ'}</span>
              </a>
            )}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {outUrl && <img src={outUrl} alt="Collage" className="max-h-96 rounded-2xl shadow-md mx-auto" />}
        </div>
      )}
    </div>
  );
}

/* ========================= 6. IMAGE SQUARE BLUR ========================= */
export function ImageSquareBlur({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [blurPx, setBlurPx] = useState(28);
  const [outUrl, setOutUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => {
      const size = Math.min(1200, Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;

      ctx.save();
      ctx.filter = `blur(${blurPx}px) brightness(0.85)`;
      const coverScale = Math.max(size / img.naturalWidth, size / img.naturalHeight) * 1.1;
      const bw = img.naturalWidth * coverScale;
      const bh = img.naturalHeight * coverScale;
      ctx.drawImage(img, (size - bw) / 2, (size - bh) / 2, bw, bh);
      ctx.restore();

      const fitScale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
      const fw = img.naturalWidth * fitScale;
      const fh = img.naturalHeight * fitScale;
      ctx.drawImage(img, (size - fw) / 2, (size - fh) / 2, fw, fh);
      setOutUrl(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.src = imgSrc;
  }, [imgSrc, blurPx]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Select a photo to make square without cropping' : 'عکس را انتخاب کنید تا بدون برش مربعی شود'}</span>
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setImgSrc(URL.createObjectURL(f)); }} className="hidden" />
      </label>

      {outUrl && (
        <div className="space-y-4 text-center">
          <div className="max-w-xs mx-auto">
            <label className="block text-xs font-bold text-slate-500">{isEn ? `Background Blur (${blurPx}px)` : `میزان ماتی پس‌زمینه (${blurPx}px)`}</label>
            <input type="range" min={5} max={60} value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} className="w-full" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outUrl} alt="Square blur preview" className="max-h-96 rounded-2xl shadow-md mx-auto" />
          <a href={outUrl} download="square-blur.jpg" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Square Image' : 'دانلود عکس مربعی'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 7. IMAGE COMPARE ========================= */
export function ImageCompare({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [before, setBefore] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [pos, setPos] = useState<number>(50);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-5 cursor-pointer hover:border-blue-500">
          <Upload className="w-6 h-6 text-blue-600 mb-1" />
          <span className="text-xs font-bold">{before ? (isEn ? 'Change Before Image' : 'تغییر عکس اول (قبل)') : (isEn ? 'Upload Before Image' : 'آپلود عکس اول (قبل)')}</span>
          <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setBefore(URL.createObjectURL(f)); }} className="hidden" />
        </label>
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-5 cursor-pointer hover:border-blue-500">
          <Upload className="w-6 h-6 text-emerald-600 mb-1" />
          <span className="text-xs font-bold">{after ? (isEn ? 'Change After Image' : 'تغییر عکس دوم (بعد)') : (isEn ? 'Upload After Image' : 'آپلود عکس دوم (بعد)')}</span>
          <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setAfter(URL.createObjectURL(f)); }} className="hidden" />
        </label>
      </div>

      {before && after && (
        <div className="space-y-3">
          <div className="relative w-full max-w-2xl mx-auto overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 select-none" dir="ltr">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={after} alt="After" className="w-full h-auto block" />
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${pos}%` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={before} alt="Before" className="w-full h-full object-cover max-w-none" style={{ width: '100%' }} />
            </div>
            <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }} />
          </div>
          <div className="max-w-2xl mx-auto">
            <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================= 8. VIDEO FRAME CAPTURE ========================= */
export function VideoFrameCapture({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [frameUrl, setFrameUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d')!.drawImage(v, 0, 0);
    setFrameUrl(canvas.toDataURL('image/png'));
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Video className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Select a video file (MP4, WebM, MOV)' : 'یک فایل ویدیویی انتخاب کنید (MP4، WebM، MOV)'}</span>
        <input type="file" accept="video/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setVideoUrl(URL.createObjectURL(f)); setFrameUrl(null); } }} className="hidden" />
      </label>

      {videoUrl && (
        <div className="space-y-4">
          <video ref={videoRef} src={videoUrl} controls className="w-full max-h-96 rounded-2xl bg-black" />
          <button type="button" onClick={capture} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">
            <Camera className="w-4 h-4" />
            <span>{isEn ? 'Capture Current Frame' : 'گرفتن عکس از همین لحظه ویدیو'}</span>
          </button>
        </div>
      )}

      {frameUrl && (
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={frameUrl} alt="Captured frame" className="max-h-80 rounded-2xl shadow-md mx-auto" />
          <a href={frameUrl} download={`video-frame-${Date.now()}.png`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download PNG Frame' : 'دانلود عکس PNG'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 9. SCREEN RECORDER ========================= */
export function ScreenRecorder({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [recording, setRecording] = useState(false);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    setError(null);
    setVideoUrl(null);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: includeAudio });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setVideoUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
      };
      stream.getVideoTracks()[0].onended = () => { if (rec.state !== 'inactive') rec.stop(); };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError(isEn ? 'Screen recording permission was cancelled or is unsupported.' : 'دسترسی ضبط صفحه لغو شد یا در این مرورگر پشتیبانی نمی‌شود.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={includeAudio} onChange={(e) => setIncludeAudio(e.target.checked)} disabled={recording} className="rounded text-blue-600" />
          <span>{isEn ? 'Capture system/tab audio' : 'ضبط صدای سیستم / تب'}</span>
        </label>

        {!recording ? (
          <button type="button" onClick={startRecording} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold">
            <Circle className="w-4 h-4 fill-current" />
            <span>{isEn ? 'Start Screen Recording' : 'شروع ضبط صفحه نمایش'}</span>
          </button>
        ) : (
          <button type="button" onClick={stopRecording} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-800 text-white text-sm font-bold animate-pulse">
            <Square className="w-4 h-4 fill-current" />
            <span>{isEn ? 'Stop Recording' : 'توقف ضبط'}</span>
          </button>
        )}
      </div>

      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

      {videoUrl && (
        <div className="space-y-3">
          <video src={videoUrl} controls className="w-full max-h-96 rounded-2xl bg-black" />
          <a href={videoUrl} download={`screen-recording-${Date.now()}.webm`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Recording (WebM)' : 'دانلود ویدیو (WebM)'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 10. IMAGES TO GIF / ANIMATION ========================= */
export function ImagesToGif({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [frames, setFrames] = useState<string[]>([]);
  const [fps, setFps] = useState<number>(2);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (frames.length < 2) return;
    const id = setInterval(() => setCurrentIdx((i) => (i + 1) % frames.length), Math.round(1000 / fps));
    return () => clearInterval(id);
  }, [frames, fps]);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    setFrames(files.map((f) => URL.createObjectURL(f)));
    setVideoUrl(null);
  };

  const exportAnimation = async () => {
    if (frames.length < 2) return;
    setIsExporting(true);
    try {
      const imgs = await Promise.all(
        frames.map(
          (src) =>
            new Promise<HTMLImageElement>((res) => {
              const img = new Image();
              img.onload = () => res(img);
              img.src = src;
            })
        )
      );
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 720;
      const ctx = canvas.getContext('2d')!;
      const stream = canvas.captureStream(30);
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.start();

      for (let loop = 0; loop < 2; loop++) {
        for (const img of imgs) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const s = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
          const w = img.naturalWidth * s;
          const h = img.naturalHeight * s;
          ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
          await new Promise((r) => setTimeout(r, Math.round(1000 / fps)));
        }
      }

      await new Promise<void>((resolve) => {
        rec.onstop = () => {
          setVideoUrl(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })));
          resolve();
        };
        rec.stop();
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Film className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Select 2+ images to create a looping animation' : '۲ یا چند عکس برای ساخت انیمیشن متحرک انتخاب کنید'}</span>
        <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
      </label>

      {frames.length >= 2 && (
        <div className="space-y-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={frames[currentIdx % frames.length]} alt="Animation preview" className="max-h-72 rounded-2xl shadow-md mx-auto" />
          <div className="max-w-xs mx-auto">
            <label className="block text-xs font-bold text-slate-500">{isEn ? `Speed (${fps} frames/sec)` : `سرعت (${fps} فریم در ثانیه)`}</label>
            <input type="range" min={1} max={10} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full" />
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={exportAnimation} disabled={isExporting} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold disabled:opacity-60">
              <Film className="w-4 h-4" />
              <span>{isExporting ? (isEn ? 'Rendering...' : 'در حال ساخت...') : (isEn ? 'Export Animation' : 'ساخت و دانلود فایل متحرک')}</span>
            </button>
            {videoUrl && (
              <a href={videoUrl} download="animation.webm" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download Animation' : 'دانلود انیمیشن'}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
