'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Mic, MicOff, Copy, Check, Play, Pause, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { CloudDocBar } from '@/components/CloudDocBar';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

/* ========================= 1. SPEECH TO TEXT ========================= */
export function SpeechToText({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [lang, setLang] = useState<'fa-IR' | 'en-US'>(isEn ? 'en-US' : 'fa-IR');
  const [listening, setListening] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const recRef = useRef<any>(null);

  const toggle = () => {
    setError(null);
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError(isEn ? 'Speech Recognition is not supported in this browser (try Chrome or Edge).' : 'تایپ صوتی در این مرورگر پشتیبانی نمی‌شود (لطفاً با کروم یا اج باز کنید).');
      return;
    }
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      let chunk = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) chunk += e.results[i][0].transcript + ' ';
      }
      if (chunk) setText((prev) => prev + chunk);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={lang} onChange={(e) => setLang(e.target.value as any)} disabled={listening} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="fa-IR">فارسی (Iran)</option>
          <option value="en-US">English (US)</option>
        </select>
        <button type="button" onClick={toggle} className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold ${listening ? 'bg-rose-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}`}>
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span>{listening ? (isEn ? 'Stop Listening' : 'توقف ضبط') : (isEn ? 'Start Voice Typing' : 'شروع تایپ صوتی')}</span>
        </button>
        {text && (
          <button type="button" onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy' : 'کپی')}</span>
          </button>
        )}
      </div>
      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={isEn ? 'Spoken text will appear here...' : 'متن گفتار شما اینجا تایپ می‌شود...'} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm leading-relaxed" />
    </div>
  );
}

/* ========================= 2. FIND & REPLACE ========================= */
export function FindAndReplace({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [text, setText] = useState(isEn ? 'Hello world! Hello ZebraCode.' : 'سلام دنیا! سلام به کاربران زبراکد.');
  const [find, setFind] = useState(isEn ? 'Hello' : 'سلام');
  const [replace, setReplace] = useState(isEn ? 'Hi' : 'درود');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);

  const output = useMemo(() => {
    if (!find) return text;
    try {
      const flags = caseSensitive ? 'g' : 'gi';
      const re = useRegex ? new RegExp(find, flags) : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
      return text.replace(re, replace);
    } catch {
      return text;
    }
  }, [text, find, replace, useRegex, caseSensitive]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={isEn ? 'Find...' : 'عبارت جستجو...'} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={replace} onChange={(e) => setReplace(e.target.value)} placeholder={isEn ? 'Replace with...' : 'جایگزینی با...'} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
      </div>
      <div className="flex gap-4 text-xs font-bold">
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />Regex</label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />{isEn ? 'Case Sensitive' : 'حساس به حروف بزرگ/کوچک'}</label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <textarea rows={7} readOnly value={output} className="w-full p-4 rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 text-sm" />
      </div>
    </div>
  );
}

/* ========================= 3. MORSE CODE ========================= */
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.', ' ': '/',
};
const REV_MORSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

export function MorseCode({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('SOS ZEBRACODE');

  const output = mode === 'encode'
    ? input.toUpperCase().split('').map((ch) => MORSE_MAP[ch] || '').filter(Boolean).join(' ')
    : input.trim().split(/\s+/).map((tok) => (tok === '/' ? ' ' : REV_MORSE[tok] || '')).join('');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode('encode')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${mode === 'encode' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Text → Morse' : 'متن به مورس'}</button>
        <button type="button" onClick={() => setMode('decode')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${mode === 'decode' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Morse → Text' : 'مورس به متن'}</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={5} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm" />
        <textarea rows={5} dir="ltr" readOnly value={output} className="w-full p-4 rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 font-mono text-sm" />
      </div>
    </div>
  );
}

/* ========================= 4. FANCY TEXT GENERATOR ========================= */
const MAP_BOLD = (s: string) => s.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1d400 - 65 : 0x1d41a - 97)));
const MAP_ITALIC = (s: string) => s.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1d434 - 65 : 0x1d44e - 97)));
const MAP_MONO = (s: string) => s.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1d670 - 65 : 0x1d68a - 97)));

export function FancyTextGenerator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [input, setInput] = useState('ZebraCode Kit');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const variants = [
    { id: 'bold', label: 'Bold Serif', val: MAP_BOLD(input) },
    { id: 'italic', label: 'Italic', val: MAP_ITALIC(input) },
    { id: 'mono', label: 'Monospace', val: MAP_MONO(input) },
    { id: 'spaced', label: 'A e s t h e t i c', val: input.split('').join(' ') },
    { id: 'rev', label: 'Reversed', val: input.split('').reverse().join('') },
    { id: 'stars', label: 'Decorated Bio', val: `✦ ${input} ✦` },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={isEn ? 'Type your bio or name...' : 'متن بیو یا نام خود را بنویسید...'} className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {variants.map((v) => (
          <div key={v.id} className="flex items-center justify-between gap-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">{v.label}</div>
              <div className="text-sm font-bold truncate mt-0.5">{v.val}</div>
            </div>
            <button type="button" onClick={() => { navigator.clipboard.writeText(v.val); setCopiedId(v.id); setTimeout(() => setCopiedId(null), 1500); }} className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
              {copiedId === v.id ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 5. KEYWORD DENSITY ========================= */
export function KeywordDensity({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [text, setText] = useState(isEn ? 'SEO tools help writers check keyword density and optimize content for search engines. Good SEO content is clear.' : 'ابزار سئو به نویسندگان کمک می‌کند چگالی کلمات کلیدی را بررسی کنند و محتوای سئو شده تولید کنند.');

  const stats = useMemo(() => {
    const words = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1);
    const freq: Record<string, number> = {};
    words.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
    const rows = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([word, count]) => ({
      word,
      count,
      pct: words.length > 0 ? ((count / words.length) * 100).toFixed(1) : '0',
    }));
    return { total: words.length, rows };
  }, [text]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      <div className="text-xs font-bold text-slate-500">{isEn ? `Total Words: ${stats.total}` : `تعداد کل کلمات: ${stats.total}`}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
        {stats.rows.map((r) => (
          <div key={r.word} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
            <span className="font-bold truncate">{r.word}</span>
            <span className="font-mono text-blue-600 font-bold">{r.count} ({r.pct}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 6. CONTACT EXTRACTOR ========================= */
export function ContactExtractor({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [text, setText] = useState('Contact ali@zebracode.ir or call 09123456789, visit https://kit.zebracode.ir');

  const emails = Array.from(new Set(text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []));
  const urls = Array.from(new Set(text.match(/https?:\/\/[^\s,]+/g) || []));
  const phones = Array.from(new Set(text.match(/(?:\+98|0)?9\d{9}|\+?\d{10,14}/g) || []));

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={isEn ? 'Paste text containing emails, URLs, or phone numbers...' : 'متن حاوی ایمیل، لینک و شماره تماس را اینجا قرار دهید...'} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: isEn ? `Emails (${emails.length})` : `ایمیل‌ها (${emails.length})`, items: emails },
          { title: isEn ? `Phones (${phones.length})` : `شماره‌ها (${phones.length})`, items: phones },
          { title: isEn ? `Links (${urls.length})` : `لینک‌ها (${urls.length})`, items: urls },
        ].map((g) => (
          <div key={g.title} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="text-xs font-bold text-blue-600">{g.title}</div>
            <div className="space-y-1 text-xs font-mono break-all" dir="ltr">
              {g.items.length === 0 ? <span className="text-slate-400">—</span> : g.items.map((x) => <div key={x}>{x}</div>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 7. KEYBOARD LAYOUT FIXER ========================= */
const EN_TO_FA_KEYS: Record<string, string> = {
  q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح', '[': 'ج', ']': 'چ',
  a: 'ش', s: 'س', d: 'ی', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م', ';': 'ک', "'": 'گ',
  z: 'ظ', x: 'ط', c: 'ز', v: 'ر', b: 'ذ', n: 'د', m: 'پ', ',': 'و', 'H': 'آ',
};
const FA_TO_EN_KEYS: Record<string, string> = Object.fromEntries(Object.entries(EN_TO_FA_KEYS).map(([k, v]) => [v, k]));

export function KeyboardLayoutFixer({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [dir, setDir] = useState<'en2fa' | 'fa2en'>('en2fa');
  const [input, setInput] = useState('sghl f, .fvh;n');

  const output = dir === 'en2fa'
    ? input.split('').map((c) => EN_TO_FA_KEYS[c] || EN_TO_FA_KEYS[c.toLowerCase()] || c).join('')
    : input.split('').map((c) => FA_TO_EN_KEYS[c] || c).join('');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex gap-2">
        <button type="button" onClick={() => setDir('en2fa')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${dir === 'en2fa' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Mistyped English → Persian (sghl → سلام)' : 'انگلیسی اشتباهی به فارسی (sghl ← سلام)'}</button>
        <button type="button" onClick={() => setDir('fa2en')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${dir === 'fa2en' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Mistyped Persian → English' : 'فارسی اشتباهی به انگلیسی'}</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <textarea rows={5} readOnly value={output} className="w-full p-4 rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 text-sm font-bold" />
      </div>
    </div>
  );
}

/* ========================= 8. POMODORO TIMER ========================= */
export function PomodoroTimer({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextPhase = phase === 'work' ? 'break' : 'work';
          setPhase(nextPhase);
          return nextPhase === 'work' ? 25 * 60 : 5 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-6">
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => { setPhase('work'); setSecondsLeft(25 * 60); setRunning(false); }} className={`px-4 py-2 rounded-xl text-xs font-bold ${phase === 'work' ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{isEn ? 'Focus (25m)' : 'تمرکز (۲۵ دقیقه)'}</button>
        <button type="button" onClick={() => { setPhase('break'); setSecondsLeft(5 * 60); setRunning(false); }} className={`px-4 py-2 rounded-xl text-xs font-bold ${phase === 'break' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{isEn ? 'Break (5m)' : 'استراحت (۵ دقیقه)'}</button>
      </div>
      <div className="text-6xl font-black font-mono text-slate-900 dark:text-white" dir="ltr">{mm}:{ss}</div>
      <div className="flex justify-center gap-3">
        <button type="button" onClick={() => setRunning(!running)} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold">
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{running ? (isEn ? 'Pause' : 'توقف') : (isEn ? 'Start' : 'شروع')}</span>
        </button>
        <button type="button" onClick={() => { setRunning(false); setSecondsLeft(phase === 'work' ? 25 * 60 : 5 * 60); }} className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800"><RotateCcw className="w-5 h-5" /></button>
      </div>
    </div>
  );
}

/* ========================= 9. COUNTDOWN TIMER ========================= */
export function CountdownTimer({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [target, setTarget] = useState('2027-03-21T00:00');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = Math.max(0, new Date(target).getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 text-center">
      <input type="datetime-local" value={target} onChange={(e) => setTarget(e.target.value)} className="px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
      <div className="grid grid-cols-4 gap-3 max-w-lg mx-auto">
        {[
          { val: days, label: isEn ? 'Days' : 'روز' },
          { val: hours, label: isEn ? 'Hours' : 'ساعت' },
          { val: mins, label: isEn ? 'Minutes' : 'دقیقه' },
          { val: secs, label: isEn ? 'Seconds' : 'ثانیه' },
        ].map((b) => (
          <div key={b.label} className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900">
            <div className="text-3xl font-black font-mono text-blue-600">{b.val}</div>
            <div className="text-xs text-slate-500 mt-1">{b.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 10. WORK HOURS CALCULATOR ========================= */
export function WorkHoursCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [start, setStart] = useState('08:30');
  const [end, setEnd] = useState('17:30');
  const [breakMin, setBreakMin] = useState(45);
  const [days, setDays] = useState(5);

  const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const dailyMin = Math.max(0, toMin(end) - toMin(start) - breakMin);
  const weeklyHours = (dailyMin * days) / 60;
  const overtimeHours = Math.max(0, weeklyHours - 44);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Start Time' : 'ساعت ورود'}</label><input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'End Time' : 'ساعت خروج'}</label><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Break (min)' : 'استراحت (دقیقه)'}</label><input type="number" min={0} value={breakMin} onChange={(e) => setBreakMin(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Work Days / Week' : 'روز کار در هفته'}</label><input type="number" min={1} max={7} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200"><div className="text-xs text-slate-500">{isEn ? 'Net Daily Hours' : 'کارکرد خالص روزانه'}</div><div className="text-2xl font-black font-mono mt-1">{(dailyMin / 60).toFixed(2)} h</div></div>
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Total Weekly Hours' : 'جمع ساعات هفتگی'}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1">{weeklyHours.toFixed(1)} h</div></div>
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs text-emerald-700">{isEn ? 'Overtime (>44h)' : 'اضافه‌کاری (بالای ۴۴ ساعت)'}</div><div className="text-2xl font-black font-mono text-emerald-600 mt-1">{overtimeHours.toFixed(1)} h</div></div>
      </div>
    </div>
  );
}

/* ========================= 11. QUICK NOTES ========================= */
export function QuickNotes({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [note, setNote] = useState('');

  useEffect(() => {
    try { setNote(localStorage.getItem('zebracode_kit_quick_notes') || ''); } catch { /* ignore */ }
  }, []);

  const update = (v: string) => {
    setNote(v);
    try { localStorage.setItem('zebracode_kit_quick_notes', v); } catch { /* ignore */ }
  };

  return (
    <div className="space-y-4">
      <CloudDocBar
        toolSlug="quick-notes"
        locale={locale}
        defaultTitle={isEn ? 'My Notes' : 'یادداشت من'}
        getPayload={() => ({ note })}
        onLoadPayload={(p) => { if (typeof p.note === 'string') update(p.note); }}
      />
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{isEn ? 'Auto-saved locally in your browser' : 'ذخیره خودکار در مرورگر شما (بدون نیاز به اینترنت)'}</span>
          <button type="button" onClick={() => update('')} className="text-rose-500 font-bold hover:underline">{isEn ? 'Clear' : 'پاک کردن'}</button>
        </div>
        <textarea rows={12} value={note} onChange={(e) => update(e.target.value)} placeholder={isEn ? 'Write your notes or tasks here...' : 'یادداشت‌ها یا کارهای روزانه خود را اینجا بنویسید...'} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm leading-relaxed" />
      </div>
    </div>
  );
}

/* ========================= 12. BODY FAT CALCULATOR ========================= */
export function BodyFatCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [height, setHeight] = useState(175);
  const [neck, setNeck] = useState(38);
  const [waist, setWaist] = useState(86);
  const [hip, setHip] = useState(96);

  const bf = gender === 'male'
    ? 495 / (1.0324 - 0.19077 * Math.log10(Math.max(1, waist - neck)) + 0.15456 * Math.log10(Math.max(1, height))) - 450
    : 495 / (1.29579 - 0.35004 * Math.log10(Math.max(1, waist + hip - neck)) + 0.221 * Math.log10(Math.max(1, height))) - 450;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <select value={gender} onChange={(e) => setGender(e.target.value as any)} className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="male">{isEn ? 'Male' : 'آقا'}</option>
          <option value="female">{isEn ? 'Female' : 'خانم'}</option>
        </select>
        <div><label className="text-[10px] text-slate-400 block">{isEn ? 'Height (cm)' : 'قد (cm)'}</label><input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" /></div>
        <div><label className="text-[10px] text-slate-400 block">{isEn ? 'Neck (cm)' : 'دور گردن (cm)'}</label><input type="number" value={neck} onChange={(e) => setNeck(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" /></div>
        <div><label className="text-[10px] text-slate-400 block">{isEn ? 'Waist (cm)' : 'دور کمر (cm)'}</label><input type="number" value={waist} onChange={(e) => setWaist(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" /></div>
        {gender === 'female' && <div><label className="text-[10px] text-slate-400 block">{isEn ? 'Hip (cm)' : 'دور باسن (cm)'}</label><input type="number" value={hip} onChange={(e) => setHip(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" /></div>}
      </div>
      <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
        <div className="text-xs font-bold text-blue-700">{isEn ? 'Estimated Body Fat (US Navy Method)' : 'درصد چربی تقریبی بدن (روش استاندارد)'}</div>
        <div className="mt-2 text-4xl font-black font-mono text-blue-600">{Math.max(3, Math.min(60, bf)).toFixed(1)}%</div>
      </div>
    </div>
  );
}

/* ========================= 13. WEIGHT GOAL CALCULATOR ========================= */
export function WeightGoalCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [current, setCurrent] = useState(82);
  const [target, setTarget] = useState(74);
  const [weeklyPace, setWeeklyPace] = useState(0.5);

  const diff = Math.abs(current - target);
  const weeks = weeklyPace > 0 ? Math.ceil(diff / weeklyPace) : 0;
  const dailyCalorieDelta = Math.round((weeklyPace * 7700) / 7);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Current Weight (kg)' : 'وزن فعلی (کیلوگرم)'}</label><input type="number" value={current} onChange={(e) => setCurrent(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Goal Weight (kg)' : 'وزن هدف (کیلوگرم)'}</label><input type="number" value={target} onChange={(e) => setTarget(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Weekly Pace (kg/week)' : 'سرعت هفتگی (کیلو در هفته)'}</label><select value={weeklyPace} onChange={(e) => setWeeklyPace(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-xs"><option value={0.25}>0.25 kg ({isEn ? 'Gentle' : 'ملایم'})</option><option value={0.5}>0.5 kg ({isEn ? 'Healthy Standard' : 'استاندارد و سالم'})</option><option value={0.75}>0.75 kg ({isEn ? 'Fast' : 'سریع'})</option></select></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Estimated Time to Goal' : 'زمان تقریبی رسیدن به هدف'}</div><div className="text-3xl font-black font-mono text-blue-600 mt-1">{weeks} {isEn ? 'Weeks' : 'هفته'}</div></div>
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs text-emerald-700">{current > target ? (isEn ? 'Daily Calorie Deficit' : 'کسری کالری روزانه لازم') : (isEn ? 'Daily Calorie Surplus' : 'مازاد کالری روزانه لازم')}</div><div className="text-3xl font-black font-mono text-emerald-600 mt-1">{dailyCalorieDelta} kcal</div></div>
      </div>
    </div>
  );
}

/* ========================= 14. HEART RATE ZONES ========================= */
export function HeartRateZones({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [age, setAge] = useState(30);
  const maxHr = Math.max(120, 220 - age);
  const zones = [
    { name: isEn ? 'Zone 1 — Warm Up (50–60%)' : 'زون ۱ — گرم‌کردن (۵۰ تا ۶۰٪)', min: 0.5, max: 0.6 },
    { name: isEn ? 'Zone 2 — Fat Burn (60–70%)' : 'زون ۲ — چربی‌سوزی (۶۰ تا ۷۰٪)', min: 0.6, max: 0.7 },
    { name: isEn ? 'Zone 3 — Aerobic / Cardio (70–80%)' : 'زون ۳ — هوازی و استقامت (۷۰ تا ۸۰٪)', min: 0.7, max: 0.8 },
    { name: isEn ? 'Zone 4 — Anaerobic (80–90%)' : 'زون ۴ — بی‌هوازی و سرعت (۸۰ تا ۹۰٪)', min: 0.8, max: 0.9 },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="max-w-xs">
        <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? `Your Age (${age} years) — Max HR: ${maxHr} bpm` : `سن شما (${age} سال) — حداکثر ضربان: ${maxHr} bpm`}</label>
        <input type="range" min={14} max={85} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {zones.map((z) => (
          <div key={z.name} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span className="text-xs font-bold">{z.name}</span>
            <span className="text-sm font-black font-mono text-rose-600">{Math.round(maxHr * z.min)}–{Math.round(maxHr * z.max)} bpm</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 15. COLOR BLIND TEST ========================= */
const PLATES = [
  { num: '12', bg: '#84cc16', fg: '#ef4444' },
  { num: '8', bg: '#22c55e', fg: '#f97316' },
  { num: '29', bg: '#10b981', fg: '#dc2626' },
  { num: '74', bg: '#a3e635', fg: '#ea580c' },
  { num: '45', bg: '#4ade80', fg: '#e11d48' },
];

export function ColorBlindTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [score, setScore] = useState(0);
  const done = step >= PLATES.length;

  const submit = () => {
    if (answer.trim() === PLATES[step].num) setScore((s) => s + 1);
    setAnswer('');
    setStep((s) => s + 1);
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-5">
      {!done ? (
        <>
          <div className="text-xs font-bold text-slate-500">{isEn ? `Plate ${step + 1} of ${PLATES.length}` : `تصویر ${step + 1} از ${PLATES.length}`}</div>
          <div className="w-52 h-52 mx-auto rounded-full flex items-center justify-center shadow-inner" style={{ background: `radial-gradient(circle, ${PLATES[step].bg} 55%, #65a30d 100%)` }}>
            <span className="text-6xl font-black font-mono tracking-widest select-none" style={{ color: PLATES[step].fg, opacity: 0.85 }}>{PLATES[step].num}</span>
          </div>
          <div className="flex gap-2">
            <input value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder={isEn ? 'What number do you see?' : 'چه عددی می‌بینید؟'} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono font-bold" />
            <button type="button" onClick={submit} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isEn ? 'Next' : 'بعدی'}</button>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="text-4xl font-black font-mono text-blue-600">{score} / {PLATES.length}</div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {score === PLATES.length
              ? (isEn ? 'Normal color vision screening result.' : 'نتیجه غربالگری اولیه دید رنگ شما طبیعی است.')
              : (isEn ? 'Some plates were missed. Consider an official eye exam.' : 'برخی اعداد اشتباه تشخیص داده شدند؛ برای اطمینان به چشم‌پزشک مراجعه کنید.')}
          </p>
          <button type="button" onClick={() => { setStep(0); setScore(0); }} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isEn ? 'Restart Test' : 'شروع مجدد'}</button>
        </div>
      )}
    </div>
  );
}

/* ========================= 16. BREATHING TIMER (4-7-8) ========================= */
export function BreathingTimer({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => (t + 1) % 19), 1000);
    return () => clearInterval(id);
  }, [running]);

  const phase = tick < 4
    ? { label: isEn ? 'Inhale (4s)' : 'دم عمیق (۴ ثانیه)', rem: 4 - tick, scale: 'scale-110 bg-blue-600' }
    : tick < 11
    ? { label: isEn ? 'Hold Breath (7s)' : 'نگه داشتن نفس (۷ ثانیه)', rem: 11 - tick, scale: 'scale-110 bg-indigo-600' }
    : { label: isEn ? 'Exhale Slowly (8s)' : 'بازدم آرام (۸ ثانیه)', rem: 19 - tick, scale: 'scale-90 bg-emerald-600' };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-6">
      <div className={`w-48 h-48 mx-auto rounded-full text-white flex flex-col items-center justify-center transition-all duration-1000 shadow-lg ${running ? phase.scale : 'bg-slate-700'}`}>
        <div className="text-4xl font-black font-mono">{running ? phase.rem : '4-7-8'}</div>
        <div className="text-xs font-bold mt-1">{running ? phase.label : (isEn ? 'Ready to Relax' : 'آماده آرامش')}</div>
      </div>
      <button type="button" onClick={() => { setRunning(!running); setTick(0); }} className="px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold">
        {running ? (isEn ? 'Stop' : 'توقف') : (isEn ? 'Start 4-7-8 Breathing' : 'شروع تمرین تنفس ۴-۷-۸')}
      </button>
    </div>
  );
}
