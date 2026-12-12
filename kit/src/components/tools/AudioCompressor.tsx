'use client';

import React, { useState } from 'react';
import { Mp3Encoder } from '@breezystack/lamejs';
import { Music, Upload, Download, RefreshCw, AlertCircle, CheckCircle2, Volume2 } from 'lucide-react';

interface AudioCompressorProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

type OutputFormat = 'mp3' | 'wav';

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function floatToInt16(float32: Float32Array): Int16Array {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return int16;
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) channels.push(buffer.getChannelData(ch));

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export function AudioCompressor({ locale = 'fa' }: AudioCompressorProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ duration: number; sampleRate: number; channels: number } | null>(null);

  const [format, setFormat] = useState<OutputFormat>('mp3');
  const [bitrate, setBitrate] = useState<number>(128);
  const [channels, setChannels] = useState<1 | 2>(1);
  const [sampleRate, setSampleRate] = useState<number>(44100);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError(null);
    setOutputUrl(null);
    setOutputSize(0);
    setProgress(0);

    try {
      const url = URL.createObjectURL(selected);
      const arrayBuf = await selected.arrayBuffer();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      await ctx.close();

      setFile(selected);
      setSourceUrl(url);
      setMeta({
        duration: decoded.duration,
        sampleRate: decoded.sampleRate,
        channels: decoded.numberOfChannels,
      });
      setChannels(decoded.numberOfChannels >= 2 ? 2 : 1);
    } catch {
      setError(
        isEn
          ? 'Could not decode this audio file. Try MP3, WAV, M4A, OGG, or WebM.'
          : 'رمزگشایی این فایل صوتی ممکن نشد. فرمت‌های MP3، WAV، M4A، OGG یا WebM را امتحان کنید.'
      );
    }
    e.target.value = '';
  };

  const applyPreset = (preset: 'voice' | 'podcast' | 'music' | 'wav') => {
    setOutputUrl(null);
    if (preset === 'voice') {
      setFormat('mp3');
      setBitrate(64);
      setChannels(1);
      setSampleRate(22050);
    } else if (preset === 'podcast') {
      setFormat('mp3');
      setBitrate(96);
      setChannels(1);
      setSampleRate(44100);
    } else if (preset === 'music') {
      setFormat('mp3');
      setBitrate(128);
      setChannels(2);
      setSampleRate(44100);
    } else {
      setFormat('wav');
      setChannels(2);
      setSampleRate(44100);
    }
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);
    setOutputUrl(null);
    setProgress(5);

    try {
      const arrayBuf = await file.arrayBuffer();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const decodeCtx = new AudioCtx();
      const decoded = await decodeCtx.decodeAudioData(arrayBuf.slice(0));
      await decodeCtx.close();
      setProgress(20);

      // Resample & downmix using OfflineAudioContext
      const targetFrames = Math.ceil(decoded.duration * sampleRate);
      const offline = new OfflineAudioContext(channels, targetFrames, sampleRate);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      setProgress(40);

      let outBlob: Blob;
      if (format === 'wav') {
        outBlob = encodeWav(rendered);
        setProgress(100);
      } else {
        const encoder = new Mp3Encoder(channels, sampleRate, bitrate);
        const left = floatToInt16(rendered.getChannelData(0));
        const right = channels === 2 ? floatToInt16(rendered.getChannelData(1)) : undefined;
        const blockSize = 1152;
        const mp3Chunks: BlobPart[] = [];
        const totalSamples = left.length;

        for (let i = 0; i < totalSamples; i += blockSize) {
          const leftChunk = left.subarray(i, i + blockSize);
          const mp3buf = right
            ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + blockSize))
            : encoder.encodeBuffer(leftChunk);
          if (mp3buf.length > 0) mp3Chunks.push(new Uint8Array(mp3buf));

          // Yield periodically so UI progress updates smoothly
          if ((i / blockSize) % 80 === 0) {
            const pct = 40 + Math.round((i / totalSamples) * 55);
            setProgress(pct);
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        const endBuf = encoder.flush();
        if (endBuf.length > 0) mp3Chunks.push(new Uint8Array(endBuf));
        outBlob = new Blob(mp3Chunks, { type: 'audio/mpeg' });
        setProgress(100);
      }

      setOutputSize(outBlob.size);
      setOutputUrl(URL.createObjectURL(outBlob));
    } catch {
      setError(isEn ? 'Failed to process audio file. Please try another file.' : 'خطا در پردازش فایل صوتی. لطفاً فایل دیگری امتحان کنید.');
    } finally {
      setIsProcessing(false);
    }
  };

  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'audio';
  const savedPercent = file && outputSize > 0 ? Math.round(((file.size - outputSize) / file.size) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 text-center">
          <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {file ? file.name : (isEn ? 'Select an audio file (MP3, WAV, M4A, OGG, WebM)' : 'یک فایل صوتی انتخاب کنید (MP3، WAV، M4A، OGG، WebM)')}
          </span>
          <span className="text-xs text-slate-500 mt-1">
            {file && meta
              ? `${formatBytes(file.size)} • ${formatDuration(meta.duration)} • ${meta.sampleRate} Hz • ${meta.channels === 1 ? 'Mono' : 'Stereo'}`
              : (isEn ? '100% browser-side processing — zero server upload' : 'پردازش ۱۰۰٪ در مرورگر شما — بدون آپلود به سرور')}
          </span>
          <input type="file" accept="audio/*" onChange={handleFile} className="hidden" />
        </label>

        {sourceUrl && (
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-blue-600" />
              <span>{isEn ? 'Original Audio Preview:' : 'پخش فایل صوتی اصلی:'}</span>
            </div>
            <audio controls src={sourceUrl} className="w-full h-10" />
          </div>
        )}

        {file && (
          <div className="space-y-5">
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => applyPreset('voice')} className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-bold transition-colors">
                {isEn ? 'Max Voice Compression (64k Mono)' : 'حداکثر فشرده‌سازی ویس (64k مونو)'}
              </button>
              <button type="button" onClick={() => applyPreset('podcast')} className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-bold transition-colors">
                {isEn ? 'Podcast Balanced (96k Mono)' : 'پادکست متعادل (96k مونو)'}
              </button>
              <button type="button" onClick={() => applyPreset('music')} className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-bold transition-colors">
                {isEn ? 'Music Standard (128k Stereo)' : 'موسیقی استاندارد (128k استریو)'}
              </button>
              <button type="button" onClick={() => applyPreset('wav')} className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-bold transition-colors">
                {isEn ? 'Convert to Lossless WAV' : 'تبدیل به WAV بی‌افت کیفیت'}
              </button>
            </div>

            {/* Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Output Format:' : 'فرمت خروجی:'}
                </label>
                <select
                  value={format}
                  onChange={(e) => { setFormat(e.target.value as OutputFormat); setOutputUrl(null); }}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="mp3">MP3 ({isEn ? 'Compressed' : 'فشرده و کم‌حجم'})</option>
                  <option value="wav">WAV ({isEn ? 'Uncompressed PCM' : 'بدون فشرده‌سازی'})</option>
                </select>
              </div>

              {format === 'mp3' && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isEn ? 'MP3 Bitrate:' : 'بیت‌ریت MP3:'}
                  </label>
                  <select
                    value={bitrate}
                    onChange={(e) => { setBitrate(Number(e.target.value)); setOutputUrl(null); }}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value={64}>64 kbps ({isEn ? 'Smallest / Voice' : 'کمترین حجم / ویس'})</option>
                    <option value={96}>96 kbps ({isEn ? 'Podcast' : 'پادکست'})</option>
                    <option value={128}>128 kbps ({isEn ? 'Standard' : 'استاندارد'})</option>
                    <option value={192}>192 kbps ({isEn ? 'High Quality' : 'کیفیت بالا'})</option>
                    <option value={256}>256 kbps ({isEn ? 'Very High' : 'کیفیت خیلی بالا'})</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Audio Channels:' : 'کانال صدا:'}
                </label>
                <select
                  value={channels}
                  onChange={(e) => { setChannels(Number(e.target.value) as 1 | 2); setOutputUrl(null); }}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value={1}>{isEn ? 'Mono (Half Size)' : 'مونو (حجم کمتر)'}</option>
                  <option value={2}>{isEn ? 'Stereo' : 'استریو'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Sample Rate:' : 'نرخ نمونه‌برداری:'}
                </label>
                <select
                  value={sampleRate}
                  onChange={(e) => { setSampleRate(Number(e.target.value)); setOutputUrl(null); }}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value={44100}>44,100 Hz ({isEn ? 'Standard' : 'استاندارد'})</option>
                  <option value={32000}>32,000 Hz</option>
                  <option value={22050}>22,050 Hz ({isEn ? 'Voice Compact' : 'فشرده برای ویس'})</option>
                  <option value={16000}>16,000 Hz ({isEn ? 'Ultra Compact' : 'حداکثر فشرده‌سازی'})</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleProcess}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-all disabled:opacity-60"
            >
              {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
              <span>
                {isProcessing
                  ? (isEn ? `Processing (${progress}%)...` : `در حال پردازش (${progress}٪)...`)
                  : (isEn ? 'Compress / Convert Audio' : 'شروع فشرده‌سازی / تبدیل صوت')}
              </span>
            </button>

            {isProcessing && (
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {outputUrl && file && (
          <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {formatBytes(file.size)} → {formatBytes(outputSize)}
                  {savedPercent > 0 && (
                    <span className="mr-2 ml-2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px]">
                      -{savedPercent}%
                    </span>
                  )}
                </span>
              </div>
              <a
                href={outputUrl}
                download={`${baseName}-compressed.${format}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                <span>{isEn ? `Download .${format.toUpperCase()}` : `دانلود فایل ${format.toUpperCase()}`}</span>
              </a>
            </div>
            <audio controls src={outputUrl} className="w-full h-10" />
          </div>
        )}
      </div>
    </div>
  );
}
