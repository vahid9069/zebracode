'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Scissors, Layers, Gauge, Mic, Square, Volume2, Play, Pause } from 'lucide-react';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

function getAudioContext(): AudioContext {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new Ctx();
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const blockAlign = numChannels * 2;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const write = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, dataSize, true);
  const chans = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

/* ========================= 1. AUDIO TRIMMER ========================= */
export function AudioTrimmer({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [fileName, setFileName] = useState('trimmed');
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [outUrl, setOutUrl] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name.replace(/\.[^.]+$/, ''));
    const ctx = getAudioContext();
    const decoded = await ctx.decodeAudioData(await f.arrayBuffer());
    await ctx.close();
    setBuffer(decoded);
    setStartSec(0);
    setEndSec(Math.round(decoded.duration * 10) / 10);
    setOutUrl(null);
  };

  const handleTrim = () => {
    if (!buffer) return;
    const s = Math.max(0, Math.min(startSec, buffer.duration));
    const e = Math.max(s + 0.1, Math.min(endSec, buffer.duration));
    const startSample = Math.floor(s * buffer.sampleRate);
    const length = Math.max(1, Math.floor((e - s) * buffer.sampleRate));
    const ctx = getAudioContext();
    const out = ctx.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      out.getChannelData(ch).set(buffer.getChannelData(ch).subarray(startSample, startSample + length));
    }
    ctx.close();
    setOutUrl(URL.createObjectURL(audioBufferToWavBlob(out)));
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{buffer ? `${fileName} (${buffer.duration.toFixed(1)}s)` : (isEn ? 'Select an audio file to trim' : 'فایل صوتی را برای برش انتخاب کنید')}</span>
        <input type="file" accept="audio/*" onChange={handleFile} className="hidden" />
      </label>

      {buffer && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? `Start Time (${startSec.toFixed(1)}s):` : `زمان شروع (${startSec.toFixed(1)} ثانیه):`}</label>
              <input type="range" min={0} max={buffer.duration} step={0.1} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? `End Time (${endSec.toFixed(1)}s):` : `زمان پایان (${endSec.toFixed(1)} ثانیه):`}</label>
              <input type="range" min={0} max={buffer.duration} step={0.1} value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className="w-full" />
            </div>
          </div>

          <button type="button" onClick={handleTrim} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold">
            <Scissors className="w-4 h-4" />
            <span>{isEn ? 'Trim Audio' : 'برش فایل صوتی'}</span>
          </button>

          {outUrl && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-3">
              <audio controls src={outUrl} className="w-full h-10" />
              <a href={outUrl} download={`${fileName}-trimmed.wav`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download Trimmed WAV' : 'دانلود فایل برش‌خورده (WAV)'}</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ========================= 2. AUDIO MERGER ========================= */
export function AudioMerger({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [files, setFiles] = useState<File[]>([]);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleMerge = async () => {
    if (files.length < 2) return;
    setIsProcessing(true);
    try {
      const ctx = getAudioContext();
      const decoded: AudioBuffer[] = [];
      for (const f of files) decoded.push(await ctx.decodeAudioData(await f.arrayBuffer()));

      const sampleRate = decoded[0].sampleRate;
      const numChannels = Math.max(...decoded.map((b) => b.numberOfChannels));
      const totalLength = decoded.reduce((sum, b) => sum + b.length, 0);
      const merged = ctx.createBuffer(numChannels, totalLength, sampleRate);

      let offset = 0;
      for (const b of decoded) {
        for (let ch = 0; ch < numChannels; ch++) {
          const src = b.getChannelData(Math.min(ch, b.numberOfChannels - 1));
          merged.getChannelData(ch).set(src, offset);
        }
        offset += b.length;
      }
      await ctx.close();
      setOutUrl(URL.createObjectURL(audioBufferToWavBlob(merged)));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{isEn ? 'Select 2 or more audio files to merge' : 'دو یا چند فایل صوتی برای چسباندن انتخاب کنید'}</span>
        <input type="file" accept="audio/*" multiple onChange={(e) => { setFiles(Array.from(e.target.files || [])); setOutUrl(null); }} className="hidden" />
      </label>

      {files.length > 0 && (
        <div className="space-y-3">
          <ul className="space-y-1.5 text-xs">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 font-semibold">{i + 1}. {f.name}</li>
            ))}
          </ul>
          <button type="button" onClick={handleMerge} disabled={files.length < 2 || isProcessing} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50">
            <Layers className="w-4 h-4" />
            <span>{isProcessing ? (isEn ? 'Merging...' : 'در حال ادغام...') : (isEn ? 'Merge Audio Files' : 'ادغام فایل‌های صوتی')}</span>
          </button>
          {outUrl && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-3">
              <audio controls src={outUrl} className="w-full h-10" />
              <a href={outUrl} download="merged-audio.wav" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download Merged WAV' : 'دانلود فایل ادغام‌شده'}</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ========================= 3. AUDIO SPEED & VOLUME ========================= */
export function AudioSpeedVolume({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [file, setFile] = useState<File | null>(null);
  const [speed, setSpeed] = useState(1.25);
  const [volume, setVolume] = useState(1.5);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const ctx = getAudioContext();
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      await ctx.close();

      const newDuration = decoded.duration / speed;
      const offline = new OfflineAudioContext(decoded.numberOfChannels, Math.ceil(newDuration * decoded.sampleRate), decoded.sampleRate);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.playbackRate.value = speed;
      const gain = offline.createGain();
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      setOutUrl(URL.createObjectURL(audioBufferToWavBlob(rendered)));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30">
        <Upload className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{file ? file.name : (isEn ? 'Select an audio file to change speed or boost volume' : 'فایل صوتی را برای تغییر سرعت یا تقویت صدا انتخاب کنید')}</span>
        <input type="file" accept="audio/*" onChange={(e) => { setFile(e.target.files?.[0] || null); setOutUrl(null); }} className="hidden" />
      </label>

      {file && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500">{isEn ? `Playback Speed (${speed.toFixed(2)}x)` : `سرعت پخش (${speed.toFixed(2)}x)`}</label>
              <input type="range" min={0.5} max={2} step={0.05} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500">{isEn ? `Volume Gain (${Math.round(volume * 100)}%)` : `بلندی صدا (${Math.round(volume * 100)}٪)`}</label>
              <input type="range" min={0.2} max={3} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full" />
            </div>
          </div>

          <button type="button" onClick={handleProcess} disabled={isProcessing} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold">
            <Gauge className="w-4 h-4" />
            <span>{isProcessing ? (isEn ? 'Processing...' : 'در حال اعمال...') : (isEn ? 'Apply Speed & Volume' : 'اعمال تغییرات صدا')}</span>
          </button>

          {outUrl && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-3">
              <audio controls src={outUrl} className="w-full h-10" />
              <a href={outUrl} download="modified-audio.wav" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download Audio' : 'دانلود فایل صوتی'}</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ========================= 4. VOICE RECORDER ========================= */
export function VoiceRecorder({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const start = async () => {
    setError(null);
    setAudioUrl(null);
    setSeconds(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        setAudioUrl(URL.createObjectURL(new Blob(chunksRef.current, { type: 'audio/webm' })));
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError(isEn ? 'Microphone access denied or unavailable.' : 'دسترسی به میکروفون داده نشد یا در دسترس نیست.');
    }
  };

  const stop = () => {
    if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-6">
      <div className="text-4xl font-black font-mono text-slate-800 dark:text-slate-100" dir="ltr">{mm}:{ss}</div>
      {!recording ? (
        <button type="button" onClick={start} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-md">
          <Mic className="w-5 h-5" />
          <span>{isEn ? 'Start Recording' : 'شروع ضبط صدا'}</span>
        </button>
      ) : (
        <button type="button" onClick={stop} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-800 text-white text-sm font-bold animate-pulse">
          <Square className="w-4 h-4 fill-current" />
          <span>{isEn ? 'Stop Recording' : 'توقف ضبط'}</span>
        </button>
      )}
      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
      {audioUrl && (
        <div className="max-w-md mx-auto space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <audio controls src={audioUrl} className="w-full h-10" />
          <a href={audioUrl} download={`voice-recording-${Date.now()}.webm`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Recording' : 'دانلود فایل ضبط‌شده'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 5. AMBIENT NOISE GENERATOR ========================= */
export function AmbientNoise({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [playing, setPlaying] = useState(false);
  const [noiseType, setNoiseType] = useState<'white' | 'pink' | 'brown'>('brown');
  const [volume, setVolume] = useState(0.35);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stopNoise = () => {
    if (ctxRef.current) {
      ctxRef.current.close();
      ctxRef.current = null;
      gainRef.current = null;
    }
    setPlaying(false);
  };

  useEffect(() => () => stopNoise(), []);

  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = volume;
  }, [volume]);

  const startNoise = (type: 'white' | 'pink' | 'brown') => {
    stopNoise();
    const ctx = getAudioContext();
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'white') {
        data[i] = white * 0.4;
      } else if (type === 'pink') {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.05) * 0.6;
      } else {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.8;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    ctxRef.current = ctx;
    gainRef.current = gain;
    setNoiseType(type);
    setPlaying(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 text-center">
      <div className="flex flex-wrap justify-center gap-3">
        {[
          { id: 'brown' as const, fa: 'صدای باران / دریا (Brown Noise)', en: 'Deep Rain / Ocean (Brown)' },
          { id: 'pink' as const, fa: 'نویز صورتی (تمرکز و مطالعه)', en: 'Soft Focus (Pink Noise)' },
          { id: 'white' as const, fa: 'نویز سفید (خواب نوزاد)', en: 'Classic White Noise' },
        ].map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => (playing && noiseType === n.id ? stopNoise() : startNoise(n.id))}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold border transition-all ${
              playing && noiseType === n.id ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            {playing && noiseType === n.id ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isEn ? n.en : n.fa}</span>
          </button>
        ))}
      </div>

      <div className="max-w-xs mx-auto space-y-1">
        <label className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1.5">
          <Volume2 className="w-4 h-4" />
          <span>{isEn ? `Volume (${Math.round(volume * 100)}%)` : `بلندی صدا (${Math.round(volume * 100)}٪)`}</span>
        </label>
        <input type="range" min={0.05} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full" />
      </div>
    </div>
  );
}
