'use client';

import React, { useState, useEffect, useRef } from 'react';
import jalaali from 'jalaali-js';
import { Volume2, Play, Square, Upload, Download, Copy, Check, RefreshCw } from 'lucide-react';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

/* ========================= 1. OVULATION CALCULATOR ========================= */
export function OvulationCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [lastPeriod, setLastPeriod] = useState(() => new Date().toISOString().slice(0, 10));
  const [cycleLength, setCycleLength] = useState(28);

  const addDays = (dateStr: string, days: number) => {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    const j = jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return isEn ? d.toISOString().slice(0, 10) : `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
  };

  const ovulationDay = cycleLength - 14;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'First Day of Last Period:' : 'اولین روز آخرین قاعدگی (میلادی):'}</label><input type="date" value={lastPeriod} onChange={(e) => setLastPeriod(e.target.value)} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? `Cycle Length (${cycleLength} days):` : `طول دوره قاعدگی (${cycleLength} روز):`}</label><input type="range" min={21} max={35} value={cycleLength} onChange={(e) => setCycleLength(Number(e.target.value))} className="w-full mt-3" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200"><div className="text-xs text-rose-700">{isEn ? 'Estimated Ovulation Day' : 'روز تخمک‌گذاری تقریبی'}</div><div className="text-xl font-black font-mono text-rose-600 mt-1" dir="ltr">{addDays(lastPeriod, ovulationDay)}</div></div>
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs text-emerald-700">{isEn ? 'Fertile Window' : 'پنجره باروری بالا'}</div><div className="text-base font-black font-mono text-emerald-600 mt-1" dir="ltr">{addDays(lastPeriod, ovulationDay - 4)} → {addDays(lastPeriod, ovulationDay + 1)}</div></div>
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Next Expected Period' : 'شروع دوره بعدی'}</div><div className="text-xl font-black font-mono text-blue-600 mt-1" dir="ltr">{addDays(lastPeriod, cycleLength)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 2. MACRO CALCULATOR ========================= */
export function MacroCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [calories, setCalories] = useState(2200);
  const [goal, setGoal] = useState<'cut' | 'maintain' | 'bulk'>('maintain');
  const splits = { cut: [0.4, 0.3, 0.3], maintain: [0.3, 0.4, 0.3], bulk: [0.3, 0.45, 0.25] };
  const [p, c, f] = splits[goal];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Daily Calorie Target (kcal):' : 'کالری روزانه هدف (کیلوکالری):'}</label><input type="number" step={50} value={calories} onChange={(e) => setCalories(Math.max(800, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Fitness Goal:' : 'هدف ورزشی:'}</label><select value={goal} onChange={(e) => setGoal(e.target.value as any)} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"><option value="cut">{isEn ? 'Fat Loss (High Protein)' : 'چربی‌سوزی / کات (پروتئین بالا)'}</option><option value="maintain">{isEn ? 'Maintenance (Balanced)' : 'تثبیت وزن (متعادل)'}</option><option value="bulk">{isEn ? 'Muscle Gain (Bulking)' : 'عضله‌سازی / حجم'}</option></select></div>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-rose-50 dark:bg-rose-950/30"><div className="text-xs text-rose-700">{isEn ? 'Protein' : 'پروتئین'}</div><div className="text-2xl font-black font-mono text-rose-600 mt-1">{Math.round((calories * p) / 4)} g</div></div>
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-blue-700">{isEn ? 'Carbs' : 'کربوهیدرات'}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1">{Math.round((calories * c) / 4)} g</div></div>
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30"><div className="text-xs text-amber-700">{isEn ? 'Fats' : 'چربی سالم'}</div><div className="text-2xl font-black font-mono text-amber-600 mt-1">{Math.round((calories * f) / 9)} g</div></div>
      </div>
    </div>
  );
}

/* ========================= 3. HEARING FREQUENCY TEST ========================= */
export function HearingFrequencyTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [freq, setFreq] = useState(1000);
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  const stop = () => {
    oscRef.current?.stop();
    ctxRef.current?.close();
    oscRef.current = null;
    ctxRef.current = null;
    setPlaying(false);
  };

  useEffect(() => () => stop(), []);
  useEffect(() => {
    if (oscRef.current) oscRef.current.frequency.value = freq;
  }, [freq]);

  const start = () => {
    stop();
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    ctxRef.current = ctx;
    oscRef.current = osc;
    setPlaying(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-5">
      <div className="text-5xl font-black font-mono text-blue-600" dir="ltr">{freq.toLocaleString()} Hz</div>
      <input type="range" min={100} max={18000} step={100} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full max-w-md mx-auto" />
      <div>
        <button type="button" onClick={playing ? stop : start} className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-white text-sm font-bold ${playing ? 'bg-rose-600' : 'bg-blue-600'}`}>
          {playing ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          <span>{playing ? (isEn ? 'Stop Tone' : 'توقف صدا') : (isEn ? 'Play Frequency Tone' : 'پخش فرکانس')}</span>
        </button>
      </div>
    </div>
  );
}

/* ========================= 4. PET AGE CALCULATOR ========================= */
export function PetAgeCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [pet, setPet] = useState<'dog' | 'cat'>('cat');
  const [years, setYears] = useState(3);

  const humanYears = years <= 0 ? 0 : years === 1 ? 15 : years === 2 ? 24 : 24 + (years - 2) * (pet === 'cat' ? 4 : 5);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 text-center">
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => setPet('cat')} className={`px-5 py-2.5 rounded-xl text-xs font-bold border ${pet === 'cat' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Cat' : 'گربه'}</button>
        <button type="button" onClick={() => setPet('dog')} className={`px-5 py-2.5 rounded-xl text-xs font-bold border ${pet === 'dog' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Dog' : 'سگ'}</button>
      </div>
      <div className="max-w-xs mx-auto">
        <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? `Pet Age: ${years} years` : `سن حیوان خانگی: ${years} سال`}</label>
        <input type="range" min={1} max={20} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full" />
      </div>
      <div className="p-6 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200">
        <div className="text-xs font-bold text-blue-700">{isEn ? 'Equivalent Human Age' : 'معادل سن انسانی'}</div>
        <div className="text-4xl font-black font-mono text-blue-600 mt-1">{humanYears} {isEn ? 'years' : 'سال'}</div>
      </div>
    </div>
  );
}

/* ========================= 5. TEXT TO SPEECH ========================= */
export function TextToSpeech({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [text, setText] = useState(isEn ? 'Hello! Welcome to ZebraCode Kit text to speech tool.' : 'Hello! Welcome to ZebraCode Kit.');
  const [rate, setRate] = useState(1);

  const speak = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={speak} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold"><Volume2 className="w-4 h-4" />{isEn ? 'Speak Text' : 'پخش صوتی متن'}</button>
        <button type="button" onClick={() => window.speechSynthesis?.cancel()} className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">{isEn ? 'Stop' : 'توقف'}</button>
        <div className="flex items-center gap-2 text-xs font-bold"><span>{rate.toFixed(1)}x</span><input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-28" /></div>
      </div>
    </div>
  );
}

/* ========================= 6. MEME GENERATOR ========================= */
export function MemeGenerator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [topText, setTopText] = useState(isEn ? 'WHEN IT WORKS' : 'وقتی کد همون بار اول');
  const [bottomText, setBottomText] = useState(isEn ? 'ON THE FIRST TRY' : 'بدون خطا اجرا میشه');
  const [outUrl, setOutUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const size = Math.max(28, Math.round(canvas.width / 12));
      ctx.font = `900 ${size}px Impact, Tahoma, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(4, Math.round(size / 8));
      ctx.textAlign = 'center';
      if (topText) { ctx.strokeText(topText, canvas.width / 2, size * 1.25); ctx.fillText(topText, canvas.width / 2, size * 1.25); }
      if (bottomText) { ctx.strokeText(bottomText, canvas.width / 2, canvas.height - size * 0.45); ctx.fillText(bottomText, canvas.width / 2, canvas.height - size * 0.45); }
      setOutUrl(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.src = imgSrc;
  }, [imgSrc, topText, bottomText]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 cursor-pointer hover:border-blue-500">
        <Upload className="w-7 h-7 text-blue-600 mb-1" />
        <span className="text-sm font-bold">{isEn ? 'Upload Meme Base Photo' : 'عکس پس‌زمینه میم را انتخاب کنید'}</span>
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setImgSrc(URL.createObjectURL(f)); }} className="hidden" />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input value={topText} onChange={(e) => setTopText(e.target.value)} placeholder={isEn ? 'Top Text' : 'متن بالا'} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder={isEn ? 'Bottom Text' : 'متن پایین'} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
      </div>
      {outUrl && (
        <div className="text-center space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outUrl} alt="Meme preview" className="max-h-96 rounded-2xl mx-auto shadow-md" />
          <a href={outUrl} download="meme.jpg" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"><Download className="w-4 h-4" />{isEn ? 'Download Meme' : 'دانلود میم'}</a>
        </div>
      )}
    </div>
  );
}

/* ========================= 7. COLOR PALETTE MAKER ========================= */
function hslToHex(h: number, s: number, l: number) {
  l /= 100;
  const a = (s * Math.min(l, 1 - l)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

export function ColorPaletteMaker({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [hue, setHue] = useState(215);
  const [copied, setCopied] = useState<string | null>(null);

  const palette = [
    hslToHex(hue, 80, 52),
    hslToHex((hue + 30) % 360, 75, 55),
    hslToHex((hue + 180) % 360, 75, 50),
    hslToHex((hue + 210) % 360, 70, 45),
    hslToHex(hue, 30, 92),
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-48">
          <label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? `Base Hue (${hue}°)` : `طیف رنگ پایه (${hue}°)`}</label>
          <input type="range" min={0} max={359} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="w-full" />
        </div>
        <button type="button" onClick={() => setHue(Math.floor(Math.random() * 360))} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"><RefreshCw className="w-4 h-4" />{isEn ? 'Random Palette' : 'پالت تصادفی'}</button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {palette.map((hex) => (
          <button key={hex} type="button" onClick={() => { navigator.clipboard.writeText(hex); setCopied(hex); setTimeout(() => setCopied(null), 1200); }} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 text-center">
            <div className="h-24 w-full" style={{ backgroundColor: hex }} />
            <div className="py-2 text-xs font-mono font-bold flex items-center justify-center gap-1">
              {copied === hex ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3 h-3 opacity-50" />}
              <span>{hex}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ========================= 8. LETTER AVATAR MAKER ========================= */
export function LetterAvatarMaker({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [initials, setInitials] = useState('ZC');
  const [bg, setBg] = useState('#2563eb');
  const [fg, setFg] = useState('#ffffff');
  const [circle, setCircle] = useState(true);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = bg;
    if (circle) { ctx.beginPath(); ctx.arc(256, 256, 250, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillRect(0, 0, 512, 512); }
    ctx.fillStyle = fg;
    ctx.font = 'bold 210px Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials.slice(0, 3).toUpperCase(), 256, 268);
    setUrl(canvas.toDataURL('image/png'));
  }, [initials, bg, fg, circle]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 text-center">
      <div className="flex flex-wrap justify-center items-center gap-3">
        <input maxLength={3} value={initials} onChange={(e) => setInitials(e.target.value)} className="w-28 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-bold" />
        <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-10 h-10 rounded-xl cursor-pointer" />
        <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="w-10 h-10 rounded-xl cursor-pointer" />
        <label className="flex items-center gap-1.5 text-xs font-bold"><input type="checkbox" checked={circle} onChange={(e) => setCircle(e.target.checked)} />{isEn ? 'Circle' : 'دایره‌ای'}</label>
      </div>
      {url && (
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Avatar" className="w-44 h-44 mx-auto shadow-md rounded-2xl" />
          <a href={url} download="letter-avatar.png" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"><Download className="w-4 h-4" />{isEn ? 'Download PNG' : 'دانلود آواتار PNG'}</a>
        </div>
      )}
    </div>
  );
}

/* ========================= 9. USERNAME GENERATOR ========================= */
const ADJ = ['swift', 'nova', 'cyber', 'pixel', 'zen', 'neon', 'bright', 'smart', 'alpha', 'lunar'];
const NOUN = ['coder', 'fox', 'wave', 'spark', 'dev', 'craft', 'mind', 'falcon', 'orbit', 'pulse'];

export function UsernameGenerator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [keyword, setKeyword] = useState('ali');
  const [seed, setSeed] = useState(1);

  const list = Array.from({ length: 8 }, (_, i) => {
    const a = ADJ[(i + seed) % ADJ.length];
    const n = NOUN[(i * 3 + seed) % NOUN.length];
    const clean = keyword.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
    return i % 2 === 0 ? `${a}_${clean}` : `${clean}.${n}${((seed + i) * 7) % 99}`;
  });

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex gap-2">
        <input dir="ltr" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Your name or keyword..." className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isEn ? 'Generate' : 'تولید جدید'}</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {list.map((u) => (
          <div key={u} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold" dir="ltr">
            <span>@{u}</span>
            <button type="button" onClick={() => navigator.clipboard.writeText(u)} className="text-blue-600 hover:underline">{isEn ? 'Copy' : 'کپی'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 10. HIJRI DATE CONVERTER ========================= */
export function HijriDateConverter({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [gregDate, setGregDate] = useState(() => new Date().toISOString().slice(0, 10));

  const d = new Date(gregDate + 'T12:00:00');
  const valid = !isNaN(d.getTime());
  const j = valid ? jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null;
  const hijriStr = valid ? new Intl.DateTimeFormat(isEn ? 'en-u-ca-islamic' : 'fa-IR-u-ca-islamic', { dateStyle: 'full' }).format(d) : '—';
  const shamsiStr = j ? `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}` : '—';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="max-w-xs mx-auto">
        <label className="block text-xs font-bold text-slate-500 mb-1 text-center">{isEn ? 'Select Gregorian Date:' : 'تاریخ میلادی را انتخاب کنید:'}</label>
        <input type="date" value={gregDate} onChange={(e) => setGregDate(e.target.value)} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs text-emerald-700">{isEn ? 'Hijri (Islamic Lunar) Date' : 'تاریخ هجری قمری'}</div><div className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-1">{hijriStr}</div></div>
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Persian (Shamsi) Date' : 'تاریخ هجری شمسی'}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1" dir="ltr">{shamsiStr}</div></div>
      </div>
    </div>
  );
}

/* ========================= 11. MEETING TIME PLANNER ========================= */
const ZONES = [
  { cityFa: 'تهران', cityEn: 'Tehran', tz: 'Asia/Tehran' },
  { cityFa: 'دبی', cityEn: 'Dubai', tz: 'Asia/Dubai' },
  { cityFa: 'استانبول', cityEn: 'Istanbul', tz: 'Europe/Istanbul' },
  { cityFa: 'برلین', cityEn: 'Berlin', tz: 'Europe/Berlin' },
  { cityFa: 'لندن', cityEn: 'London', tz: 'Europe/London' },
  { cityFa: 'نیویورک', cityEn: 'New York', tz: 'America/New_York' },
  { cityFa: 'تورنتو', cityEn: 'Toronto', tz: 'America/Toronto' },
  { cityFa: 'توکیو', cityEn: 'Tokyo', tz: 'Asia/Tokyo' },
];

export function MeetingTimePlanner({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [utcHour, setUtcHour] = useState(12);
  const base = new Date();
  base.setUTCHours(utcHour, 0, 0, 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? `Base UTC Hour: ${String(utcHour).padStart(2, '0')}:00 UTC` : `ساعت مبنای جهانی (UTC): ${String(utcHour).padStart(2, '0')}:00`}</label>
        <input type="range" min={0} max={23} value={utcHour} onChange={(e) => setUtcHour(Number(e.target.value))} className="w-full" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ZONES.map((z) => {
          const t = new Intl.DateTimeFormat('en-GB', { timeZone: z.tz, hour: '2-digit', minute: '2-digit' }).format(base);
          return (
            <div key={z.tz} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <div className="text-xs font-bold text-slate-500">{isEn ? z.cityEn : z.cityFa}</div>
              <div className="text-2xl font-black font-mono text-blue-600 mt-1" dir="ltr">{t}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ========================= 12. REACTION TIME TEST ========================= */
export function ReactionTimeTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [state, setState] = useState<'idle' | 'waiting' | 'ready' | 'done'>('idle');
  const [ms, setMs] = useState<number | null>(null);
  const startRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleClick = () => {
    if (state === 'idle' || state === 'done') {
      setState('waiting');
      setMs(null);
      timerRef.current = setTimeout(() => {
        startRef.current = performance.now();
        setState('ready');
      }, 1200 + Math.random() * 2500);
    } else if (state === 'waiting') {
      if (timerRef.current) clearTimeout(timerRef.current);
      setState('idle');
    } else if (state === 'ready') {
      setMs(Math.round(performance.now() - startRef.current));
      setState('done');
    }
  };

  const bg = state === 'ready' ? 'bg-emerald-500' : state === 'waiting' ? 'bg-rose-500' : 'bg-blue-600';

  return (
    <div onClick={handleClick} className={`cursor-pointer select-none rounded-3xl p-14 text-center text-white shadow-lg transition-colors ${bg}`}>
      <div className="text-3xl font-black">
        {state === 'idle' && (isEn ? 'Click to Start Reaction Test' : 'برای شروع تست واکنش کلیک کنید')}
        {state === 'waiting' && (isEn ? 'Wait for GREEN...' : 'صبر کنید تا سبز شود...')}
        {state === 'ready' && (isEn ? 'CLICK NOW!' : 'الان کلیک کنید!')}
        {state === 'done' && `${ms} ms`}
      </div>
      {state === 'done' && <div className="text-xs mt-2 opacity-90">{isEn ? 'Click again to retry' : 'برای تکرار دوباره کلیک کنید'}</div>}
    </div>
  );
}

/* ========================= 13. MEMORY NUMBER TEST ========================= */
export function MemoryNumberTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [level, setLevel] = useState(3);
  const [target, setTarget] = useState('');
  const [phase, setPhase] = useState<'idle' | 'show' | 'input' | 'result'>('idle');
  const [guess, setGuess] = useState('');
  const [won, setWon] = useState(false);

  const startRound = (digits: number) => {
    let num = '';
    for (let i = 0; i < digits; i++) num += Math.floor(Math.random() * 10);
    setTarget(num);
    setGuess('');
    setPhase('show');
    setTimeout(() => setPhase('input'), 1500 + digits * 350);
  };

  const check = () => {
    const ok = guess.trim() === target;
    setWon(ok);
    setPhase('result');
    if (ok) setLevel((l) => l + 1);
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-5">
      <div className="text-xs font-bold text-slate-500">{isEn ? `Level: ${level} digits` : `مرحله: ${level} رقم`}</div>
      {phase === 'idle' && (
        <button type="button" onClick={() => startRound(level)} className="px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold">{isEn ? 'Start Memory Test' : 'شروع تست حافظه عددی'}</button>
      )}
      {phase === 'show' && <div className="text-4xl font-black font-mono tracking-widest text-blue-600" dir="ltr">{target}</div>}
      {phase === 'input' && (
        <div className="space-y-3">
          <input dir="ltr" autoFocus value={guess} onChange={(e) => setGuess(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} placeholder={isEn ? 'Type the number...' : 'عدد را وارد کنید...'} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono text-xl font-bold" />
          <button type="button" onClick={check} className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">{isEn ? 'Submit' : 'بررسی'}</button>
        </div>
      )}
      {phase === 'result' && (
        <div className="space-y-3">
          <div className={`text-lg font-black ${won ? 'text-emerald-600' : 'text-rose-600'}`}>{won ? (isEn ? 'Correct!' : 'آفرین! درست بود') : (isEn ? `Wrong! Number was ${target}` : `اشتباه بود! عدد: ${target}`)}</div>
          <button type="button" onClick={() => startRound(won ? level : 3)} className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{won ? (isEn ? 'Next Level' : 'مرحله بعد') : (isEn ? 'Try Again' : 'شروع مجدد')}</button>
        </div>
      )}
    </div>
  );
}
