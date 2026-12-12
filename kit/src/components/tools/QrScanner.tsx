'use client';

import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import { ScanLine, Upload, Camera, CameraOff, Copy, Check, ExternalLink, AlertCircle } from 'lucide-react';

interface QrScannerProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function QrScanner({ locale = 'fa' }: QrScannerProps) {
  const isEn = locale === 'en';
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setError(null);
    setResult(null);

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
      URL.revokeObjectURL(url);
      if (code?.data) {
        setResult(code.data);
      } else {
        setError(isEn ? 'No QR code could be detected in this image.' : 'هیچ کد QR معتبری در این تصویر شناسایی نشد.');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(isEn ? 'Could not read image file.' : 'خواندن فایل تصویر ممکن نشد.');
    };
    img.src = url;
    e.target.value = '';
  };

  const startCamera = async () => {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play();

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const scanFrame = () => {
          const video = videoRef.current;
          if (!video || !streamRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code?.data) {
              setResult(code.data);
              stopCamera();
              return;
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };
        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setError(
        isEn
          ? 'Camera access was denied or is unavailable. You can still upload a QR image.'
          : 'دسترسی به دوربین داده نشد یا در دسترس نیست. می‌توانید عکس QR را آپلود کنید.'
      );
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const isLink = result ? /^https?:\/\//i.test(result.trim()) : false;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 cursor-pointer hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 text-center">
            <Upload className="w-7 h-7 text-blue-600 dark:text-blue-400 mb-2" />
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {isEn ? 'Scan QR from Image File' : 'اسکن QR از روی عکس'}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              {isEn ? 'PNG, JPG, WebP screenshot' : 'آپلود تصویر یا اسکرین‌شات بارکد'}
            </span>
            <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
          </label>

          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className={`flex flex-col items-center justify-center border-2 rounded-2xl p-6 transition-colors text-center ${
              cameraActive
                ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 hover:border-blue-500 text-slate-800 dark:text-slate-100'
            }`}
          >
            {cameraActive ? <CameraOff className="w-7 h-7 mb-2" /> : <Camera className="w-7 h-7 text-blue-600 dark:text-blue-400 mb-2" />}
            <span className="text-sm font-bold">
              {cameraActive ? (isEn ? 'Stop Camera' : 'توقف دوربین') : (isEn ? 'Scan Live with Camera' : 'اسکن زنده با دوربین')}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              {isEn ? 'Point your camera at a QR code' : 'دوربین را جلوی QR کد بگیرید'}
            </span>
          </button>
        </div>

        {cameraActive && (
          <div className="relative rounded-2xl overflow-hidden bg-black max-w-md mx-auto">
            <video ref={videoRef} playsInline muted className="w-full h-auto" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-48 border-2 border-blue-400 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <ScanLine className="w-4 h-4" />
                {isEn ? 'Decoded QR Content:' : 'محتوای استخراج‌شده از QR:'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy' : 'کپی')}</span>
                </button>
                {isLink && (
                  <a
                    href={result.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Open Link' : 'باز کردن لینک'}</span>
                  </a>
                )}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-900 text-sm font-mono break-all" dir="ltr">
              {result}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
