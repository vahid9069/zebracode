'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Copy, Check, Download, Camera, Mic, Volume2, RotateCw, Maximize2, Printer, Plus, Trash2 } from 'lucide-react';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

/* ========================= 1. INSTAGRAM LINE BREAK ========================= */
export function InstagramLineBreak({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [text, setText] = useState(isEn ? 'Line 1 of caption\n\nLine 2 after clean blank line\n\n#zebracode' : 'پاراگراف اول کپشن اینستاگرام\n\nپاراگراف دوم با فاصله استاندارد\n\n#زبراکد');
  const [copied, setCopied] = useState(false);

  const formatted = text.replace(/\n(?=\n)/g, '\n\u2800');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm leading-relaxed" />
      <button
        type="button"
        onClick={() => { navigator.clipboard.writeText(formatted); setCopied(true); setTimeout(() => setCopied(false), 1800); }}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold"
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        <span>{copied ? (isEn ? 'Copied for Instagram!' : 'کپی شد! در اینستاگرام پیست کنید') : (isEn ? 'Convert & Copy Caption' : 'تبدیل و کپی کپشن استاندارد')}</span>
      </button>
    </div>
  );
}

/* ========================= 2. QUOTE CARD MAKER ========================= */
export function QuoteCardMaker({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [quote, setQuote] = useState(isEn ? 'Simplicity is the soul of efficiency.' : 'سادگی، روح کارایی و زیبایی است.');
  const [author, setAuthor] = useState(isEn ? '— ZebraCode' : '— زبراکد');
  const [c1, setC1] = useState('#2563eb');
  const [c2, setC2] = useState('#7c3aed');
  const [cardUrl, setCardUrl] = useState<string | null>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(90, 90, 900, 900, 48);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px Tahoma, sans-serif';
    const words = quote.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 760 && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);

    const startY = 520 - (lines.length * 76) / 2;
    lines.forEach((l, i) => ctx.fillText(l, 540, startY + i * 76));

    ctx.font = 'bold 34px Tahoma, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(author, 540, startY + lines.length * 76 + 70);
    setCardUrl(canvas.toDataURL('image/png'));
  }, [quote, author, c1, c2]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input value={quote} onChange={(e) => setQuote(e.target.value)} className="sm:col-span-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={author} onChange={(e) => setAuthor(e.target.value)} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <div className="flex gap-2">
          <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="w-full h-10 rounded-xl cursor-pointer" />
          <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="w-full h-10 rounded-xl cursor-pointer" />
        </div>
      </div>
      {cardUrl && (
        <div className="text-center space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cardUrl} alt="Quote card" className="max-w-sm w-full mx-auto rounded-2xl shadow-lg" />
          <a href={cardUrl} download="quote-card.png" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Story Card (PNG)' : 'دانلود تصویر استوری (PNG)'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 3. INSTAGRAM ENGAGEMENT ========================= */
export function InstagramEngagement({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [followers, setFollowers] = useState(15000);
  const [likes, setLikes] = useState(850);
  const [comments, setComments] = useState(65);

  const er = followers > 0 ? ((likes + comments) / followers) * 100 : 0;
  const rating = er >= 6 ? (isEn ? 'Excellent (Viral)' : 'عالی (بسیار بالا)') : er >= 3 ? (isEn ? 'Good / Healthy' : 'خوب و استاندارد') : er >= 1 ? (isEn ? 'Average' : 'متوسط') : (isEn ? 'Low' : 'ضعیف');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Followers' : 'تعداد فالوور'}</label><input type="number" min={1} value={followers} onChange={(e) => setFollowers(Math.max(1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Average Likes' : 'میانگین لایک هر پست'}</label><input type="number" min={0} value={likes} onChange={(e) => setLikes(Math.max(0, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Average Comments' : 'میانگین کامنت هر پست'}</label><input type="number" min={0} value={comments} onChange={(e) => setComments(Math.max(0, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
      </div>
      <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
        <div className="text-xs font-bold text-blue-700">{isEn ? 'Engagement Rate (ER%)' : 'نرخ تعامل پیج (Engagement Rate)'}</div>
        <div className="mt-2 text-4xl font-black font-mono text-blue-600">{er.toFixed(2)}%</div>
        <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">{rating}</div>
      </div>
    </div>
  );
}

/* ========================= 4. CHART MAKER ========================= */
export function ChartMaker({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
  const [rows, setRows] = useState([
    { label: isEn ? 'Jan' : 'فروردین', val: 45 },
    { label: isEn ? 'Feb' : 'اردیبهشت', val: 72 },
    { label: isEn ? 'Mar' : 'خرداد', val: 58 },
    { label: isEn ? 'Apr' : 'تیر', val: 90 },
  ]);
  const [imgUrl, setImgUrl] = useState<string | null>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 520;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 900, 520);
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#e11d48', '#7c3aed', '#06b6d4'];

    if (chartType === 'bar') {
      const maxVal = Math.max(1, ...rows.map((r) => r.val));
      const barW = Math.min(110, Math.floor(720 / Math.max(1, rows.length) - 24));
      rows.forEach((r, i) => {
        const h = (r.val / maxVal) * 340;
        const x = 90 + i * (barW + 28);
        const y = 430 - h;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(x, y, barW, h);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 18px Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(r.val), x + barW / 2, y - 10);
        ctx.fillText(r.label, x + barW / 2, 465);
      });
    } else {
      const total = Math.max(1, rows.reduce((s, r) => s + Math.max(0, r.val), 0));
      let start = -Math.PI / 2;
      rows.forEach((r, i) => {
        const slice = (Math.max(0, r.val) / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(320, 260);
        ctx.arc(320, 260, 180, start, start + slice);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        start += slice;

        ctx.fillRect(560, 110 + i * 42, 20, 20);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 18px Tahoma, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${r.label}: ${r.val} (${((r.val / total) * 100).toFixed(1)}%)`, 595, 127 + i * 42);
      });
    }
    setImgUrl(canvas.toDataURL('image/png'));
  }, [rows, chartType]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button type="button" onClick={() => setChartType('bar')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${chartType === 'bar' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Bar Chart' : 'نمودار میله‌ای'}</button>
          <button type="button" onClick={() => setChartType('pie')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${chartType === 'pie' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Pie Chart' : 'نمودار دایره‌ای'}</button>
        </div>
        <button type="button" onClick={() => setRows([...rows, { label: `Item ${rows.length + 1}`, val: 50 }])} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"><Plus className="w-3.5 h-3.5" />{isEn ? 'Add Data' : 'افزودن ردیف'}</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {rows.map((r, i) => (
          <div key={i} className="flex gap-1.5">
            <input value={r.label} onChange={(e) => setRows(rows.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
            <input type="number" value={r.val} onChange={(e) => setRows(rows.map((x, idx) => idx === i ? { ...x, val: Number(e.target.value) } : x))} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
          </div>
        ))}
      </div>
      {imgUrl && (
        <div className="text-center space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgUrl} alt="Chart" className="max-w-2xl w-full mx-auto rounded-2xl border border-slate-200" />
          <a href={imgUrl} download={`chart-${chartType}.png`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"><Download className="w-4 h-4" /><span>{isEn ? 'Download Chart PNG' : 'دانلود نمودار (PNG)'}</span></a>
        </div>
      )}
    </div>
  );
}

/* ========================= 5. GDRIVE DIRECT LINK ========================= */
export function GdriveDirectLink({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [input, setInput] = useState('https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view?usp=sharing');
  const [copied, setCopied] = useState(false);

  const match = input.match(/\/d\/([a-zA-Z0-9_-]+)/) || input.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  const direct = match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : '';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <input dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://drive.google.com/file/d/FILE_ID/view" className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono" />
      {direct ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono break-all" dir="ltr">{direct}</span>
          <button type="button" onClick={() => { navigator.clipboard.writeText(direct); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy Direct Link' : 'کپی لینک مستقیم')}</span>
          </button>
        </div>
      ) : (
        <p className="text-xs text-rose-500 font-bold">{isEn ? 'Enter a valid Google Drive share URL.' : 'لینک اشتراک‌گذاری معتبر گوگل‌درایو وارد کنید.'}</p>
      )}
    </div>
  );
}

/* ========================= 6. SOCIAL LINK BUILDER ========================= */
export function SocialLinkBuilder({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [platform, setPlatform] = useState<'telegram' | 'eitaa' | 'rubika' | 'bale' | 'instagram'>('telegram');
  const [username, setUsername] = useState('zebracode');
  const [copied, setCopied] = useState(false);

  const clean = username.replace(/^@/, '').trim();
  const baseMap = {
    telegram: `https://t.me/${clean}`,
    eitaa: `https://eitaa.com/${clean}`,
    rubika: `https://rubika.ir/${clean}`,
    bale: `https://ble.ir/${clean}`,
    instagram: `https://instagram.com/${clean}`,
  };
  const link = baseMap[platform];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select value={platform} onChange={(e) => setPlatform(e.target.value as any)} className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="telegram">{isEn ? 'Telegram (t.me)' : 'تلگرام (Telegram)'}</option>
          <option value="eitaa">{isEn ? 'Eitaa (eitaa.com)' : 'ایتا (Eitaa)'}</option>
          <option value="rubika">{isEn ? 'Rubika (rubika.ir)' : 'روبیکا (Rubika)'}</option>
          <option value="bale">{isEn ? 'Bale (ble.ir)' : 'بله (Bale)'}</option>
          <option value="instagram">{isEn ? 'Instagram' : 'اینستاگرام (Instagram)'}</option>
        </select>
        <input dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@username" className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
      </div>
      <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 flex items-center justify-between gap-3">
        <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm font-mono font-bold text-blue-600 break-all" dir="ltr">{link}</a>
        <button type="button" onClick={() => { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shrink-0">
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy' : 'کپی')}</span>
        </button>
      </div>
    </div>
  );
}

/* ========================= 7. AREA CODE LOOKUP ========================= */
const AREA_CODES = [
  { code: '021', fa: 'تهران', en: 'Tehran' }, { code: '026', fa: 'البرز (کرج)', en: 'Alborz (Karaj)' },
  { code: '031', fa: 'اصفهان', en: 'Isfahan' }, { code: '051', fa: 'خراسان رضوی (مشهد)', en: 'Mashhad' },
  { code: '071', fa: 'فارس (شیراز)', en: 'Shiraz' }, { code: '041', fa: 'آذربایجان شرقی (تبریز)', en: 'Tabriz' },
  { code: '061', fa: 'خوزستان (اهواز)', en: 'Ahvaz' }, { code: '013', fa: 'گیلان (رشت)', en: 'Rasht' },
  { code: '011', fa: 'مازندران (ساری)', en: 'Sari' }, { code: '025', fa: 'قم', en: 'Qom' },
  { code: '035', fa: 'یزد', en: 'Yazd' }, { code: '034', fa: 'کرمان', en: 'Kerman' },
  { code: '076', fa: 'هرمزگان (بندرعباس)', en: 'Bandar Abbas' }, { code: '077', fa: 'بوشهر', en: 'Bushehr' },
  { code: '081', fa: 'همدان', en: 'Hamadan' }, { code: '083', fa: 'کرمانشاه', en: 'Kermanshah' },
  { code: '044', fa: 'آذربایجان غربی (ارومیه)', en: 'Urmia' }, { code: '045', fa: 'اردبیل', en: 'Ardabil' },
  { code: '024', fa: 'زنجان', en: 'Zanjan' }, { code: '028', fa: 'قزوین', en: 'Qazvin' },
  { code: '086', fa: 'مرکزی (اراک)', en: 'Arak' }, { code: '017', fa: 'گلستان (گرگان)', en: 'Gorgan' },
  { code: '023', fa: 'سمنان', en: 'Semnan' }, { code: '054', fa: 'سیستان و بلوچستان (زاهدان)', en: 'Zahedan' },
  { code: '087', fa: 'کردستان (سنندج)', en: 'Sanandaj' }, { code: '066', fa: 'لرستان (خرم‌آباد)', en: 'Khorramabad' },
  { code: '+98', fa: 'ایران (کد کشور)', en: 'Iran (Country Code)' }, { code: '+90', fa: 'ترکیه', en: 'Turkey' },
  { code: '+971', fa: 'امارات', en: 'UAE' }, { code: '+49', fa: 'آلمان', en: 'Germany' }, { code: '+1', fa: 'آمریکا / کانادا', en: 'USA / Canada' },
];

export function AreaCodeLookup({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [q, setQ] = useState('');
  const list = AREA_CODES.filter((c) => !q.trim() || c.code.includes(q.trim()) || c.fa.includes(q.trim()) || c.en.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={isEn ? 'Search code (021, 031, +98) or city...' : 'جستجوی پیش‌شماره (۰۲۱، ۰۳۱، +۹۸) یا نام شهر...'} className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto">
        {list.map((item) => (
          <div key={item.code} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-bold">{isEn ? item.en : item.fa}</span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-mono font-bold" dir="ltr">{item.code}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 8. IRAN CITY DISTANCE ========================= */
const IRAN_CITIES = [
  { id: 'tehran', fa: 'تهران', en: 'Tehran', lat: 35.6892, lon: 51.3890 },
  { id: 'mashhad', fa: 'مشهد', en: 'Mashhad', lat: 36.2605, lon: 59.6168 },
  { id: 'isfahan', fa: 'اصفهان', en: 'Isfahan', lat: 32.6546, lon: 51.6680 },
  { id: 'shiraz', fa: 'شیراز', en: 'Shiraz', lat: 29.5918, lon: 52.5837 },
  { id: 'tabriz', fa: 'تبریز', en: 'Tabriz', lat: 38.0962, lon: 46.2738 },
  { id: 'ahvaz', fa: 'اهواز', en: 'Ahvaz', lat: 31.3183, lon: 48.6706 },
  { id: 'rasht', fa: 'رشت', en: 'Rasht', lat: 37.2808, lon: 49.5832 },
  { id: 'sari', fa: 'ساری', en: 'Sari', lat: 36.5633, lon: 53.0601 },
  { id: 'yazd', fa: 'یزد', en: 'Yazd', lat: 31.8974, lon: 54.3569 },
  { id: 'kerman', fa: 'کرمان', en: 'Kerman', lat: 30.2839, lon: 57.0834 },
  { id: 'bandar', fa: 'بندرعباس', en: 'Bandar Abbas', lat: 27.1832, lon: 56.2666 },
  { id: 'kish', fa: 'کیش', en: 'Kish', lat: 26.5578, lon: 53.9801 },
];

export function IranCityDistance({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [fromId, setFromId] = useState('tehran');
  const [toId, setToId] = useState('mashhad');

  const c1 = IRAN_CITIES.find((c) => c.id === fromId)!;
  const c2 = IRAN_CITIES.find((c) => c.id === toId)!;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(c2.lat - c1.lat);
  const dLon = toRad(c2.lon - c1.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(c1.lat)) * Math.cos(toRad(c2.lat)) * Math.sin(dLon / 2) ** 2;
  const airKm = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  const roadKm = Math.round(airKm * 1.22);
  const driveHours = (roadKm / 85).toFixed(1);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select value={fromId} onChange={(e) => setFromId(e.target.value)} className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold">
          {IRAN_CITIES.map((c) => <option key={c.id} value={c.id}>{isEn ? c.en : c.fa}</option>)}
        </select>
        <select value={toId} onChange={(e) => setToId(e.target.value)} className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold">
          {IRAN_CITIES.map((c) => <option key={c.id} value={c.id}>{isEn ? c.en : c.fa}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-blue-700">{isEn ? 'Air Distance' : 'فاصله هوایی'}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1">{airKm} km</div></div>
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-emerald-700">{isEn ? 'Est. Road Distance' : 'فاصله تقریبی جاده‌ای'}</div><div className="text-2xl font-black font-mono text-emerald-600 mt-1">~{roadKm} km</div></div>
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30"><div className="text-xs text-amber-700">{isEn ? 'Est. Drive Time' : 'زمان تقریبی رانندگی'}</div><div className="text-2xl font-black font-mono text-amber-600 mt-1">~{driveHours} h</div></div>
      </div>
    </div>
  );
}

/* ========================= 9. GPS CONVERTER ========================= */
function toDms(deg: number, isLat: boolean) {
  const dir = isLat ? (deg >= 0 ? 'N' : 'S') : deg >= 0 ? 'E' : 'W';
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = ((mFloat - m) * 60).toFixed(2);
  return `${d}° ${m}' ${s}" ${dir}`;
}

export function GpsConverter({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [lat, setLat] = useState(35.6892);
  const [lon, setLon] = useState(51.3890);
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lon}`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Latitude (Decimal):' : 'عرض جغرافیایی (Latitude):'}</label><input type="number" step="0.0001" value={lat} onChange={(e) => setLat(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Longitude (Decimal):' : 'طول جغرافیایی (Longitude):'}</label><input type="number" step="0.0001" value={lon} onChange={(e) => setLon(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
      </div>
      <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-2 text-center">
        <div className="text-lg font-black font-mono text-blue-600" dir="ltr">{toDms(lat, true)} , {toDms(lon, false)}</div>
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-emerald-600 hover:underline" dir="ltr">{mapsUrl}</a>
      </div>
    </div>
  );
}

/* ========================= 10. MIC & WEBCAM TESTER ========================= */
export function MicWebcamTester({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [active, setActive] = useState(false);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
    setLevel(0);
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
      });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!streamRef.current) { ctx.close(); return; }
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((s, v) => s + v, 0) / data.length;
        setLevel(Math.min(100, Math.round(avg * 1.4)));
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      setError(isEn ? 'Could not access webcam or microphone.' : 'دسترسی به وب‌کم یا میکروفون داده نشد.');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 text-center">
      <button type="button" onClick={active ? stop : start} className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-white text-sm font-bold ${active ? 'bg-rose-600' : 'bg-blue-600'}`}>
        <Camera className="w-4 h-4" />
        <Mic className="w-4 h-4" />
        <span>{active ? (isEn ? 'Stop Test' : 'توقف تست') : (isEn ? 'Start Camera & Mic Test' : 'شروع تست وب‌کم و میکروفون')}</span>
      </button>
      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
      {active && (
        <div className="space-y-4 max-w-lg mx-auto">
          <video ref={videoRef} muted playsInline className="w-full rounded-2xl bg-black" />
          <div className="space-y-1">
            <div className="text-xs font-bold text-slate-500">{isEn ? `Microphone Level (${level}%)` : `سطح صدای میکروفون (${level}٪)`}</div>
            <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all duration-75" style={{ width: `${level}%` }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================= 11. TYPING SPEED TEST ========================= */
const SAMPLE_FA = 'سرعت تایپ بالا و دقت در نوشتن یکی از مهارت‌های بسیار کاربردی در دنیای امروز است که با تمرین روزانه بهبود می‌یابد.';
const SAMPLE_EN = 'Fast and accurate typing is a valuable everyday skill that improves steadily with consistent daily practice.';

export function TypingSpeedTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const sample = isEn ? SAMPLE_EN : SAMPLE_FA;
  const [typed, setTyped] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);

  const handleChange = (v: string) => {
    if (!startTime && v.length > 0) setStartTime(Date.now());
    setTyped(v);
  };

  const elapsedMin = startTime ? Math.max(0.05, (Date.now() - startTime) / 60000) : 0;
  const words = typed.trim().split(/\s+/).filter(Boolean).length;
  const wpm = elapsedMin > 0 ? Math.round(words / elapsedMin) : 0;
  let correctChars = 0;
  for (let i = 0; i < typed.length; i++) if (typed[i] === sample[i]) correctChars++;
  const accuracy = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-sm leading-8 font-medium select-none">{sample}</div>
      <textarea rows={4} value={typed} onChange={(e) => handleChange(e.target.value)} placeholder={isEn ? 'Start typing the text above...' : 'شروع به تایپ متن بالا کنید...'} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-4">
          <div className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-xs font-bold text-blue-700">WPM: <span className="font-mono text-lg">{wpm}</span></div>
          <div className="px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-700">{isEn ? 'Accuracy' : 'دقت'}: <span className="font-mono text-lg">{accuracy}%</span></div>
        </div>
        <button type="button" onClick={() => { setTyped(''); setStartTime(null); }} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">{isEn ? 'Reset' : 'شروع مجدد'}</button>
      </div>
    </div>
  );
}

/* ========================= 12. KEYBOARD & MOUSE TESTER ========================= */
export function KeyboardMouseTester({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [lastKey, setLastKey] = useState<string>('—');
  const [pressed, setPressed] = useState<string[]>([]);
  const [clicks, setClicks] = useState({ left: 0, middle: 0, right: 0 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      setLastKey(`${e.key} (${e.code})`);
      setPressed((prev) => [e.code, ...prev.filter((k) => k !== e.code)].slice(0, 24));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-3">
          <div className="text-xs font-bold text-slate-500">{isEn ? 'Press any key on your keyboard:' : 'هر کلیدی روی کیبورد فشار دهید:'}</div>
          <div className="text-2xl font-black font-mono text-blue-600" dir="ltr">{lastKey}</div>
          <div className="flex flex-wrap gap-1.5">
            {pressed.map((k) => <span key={k} className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-bold">{k}</span>)}
          </div>
        </div>

        <div
          onMouseDown={(e) => {
            e.preventDefault();
            if (e.button === 0) setClicks((c) => ({ ...c, left: c.left + 1 }));
            if (e.button === 1) setClicks((c) => ({ ...c, middle: c.middle + 1 }));
            if (e.button === 2) setClicks((c) => ({ ...c, right: c.right + 1 }));
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="p-5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border-2 border-dashed border-blue-300 dark:border-blue-800 text-center cursor-pointer select-none space-y-3"
        >
          <div className="text-xs font-bold text-blue-700">{isEn ? 'Click anywhere inside this box (Left / Middle / Right)' : 'داخل این کادر کلیک چپ، وسط یا راست بزنید'}</div>
          <div className="grid grid-cols-3 gap-2 font-mono text-sm font-black">
            <div className="p-2 rounded-xl bg-white dark:bg-slate-900">L: {clicks.left}</div>
            <div className="p-2 rounded-xl bg-white dark:bg-slate-900">M: {clicks.middle}</div>
            <div className="p-2 rounded-xl bg-white dark:bg-slate-900">R: {clicks.right}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 13. DEAD PIXEL TEST ========================= */
export function DeadPixelTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const colors = ['#000000', '#ffffff', '#ef4444', '#22c55e', '#3b82f6'];
  const [fullIdx, setFullIdx] = useState<number | null>(null);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4 text-center">
      <p className="text-xs text-slate-500">{isEn ? 'Click any pure color to open fullscreen inspection. Click screen to cycle colors, press ESC to exit.' : 'روی هر رنگ کلیک کنید تا تمام‌صفحه شود؛ با کلیک روی صفحه رنگ بعدی نمایش داده می‌شود.'}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {colors.map((c, idx) => (
          <button key={c} type="button" onClick={() => setFullIdx(idx)} className="w-20 h-20 rounded-2xl border-2 border-slate-300 shadow-sm flex items-center justify-center" style={{ backgroundColor: c }}>
            <Maximize2 className="w-5 h-5 text-slate-400 mix-blend-difference" />
          </button>
        ))}
      </div>
      {fullIdx !== null && (
        <div
          onClick={() => setFullIdx((i) => (i === null || i >= colors.length - 1 ? null : i + 1))}
          className="fixed inset-0 z-50 cursor-pointer flex items-end justify-center pb-8"
          style={{ backgroundColor: colors[fullIdx] }}
        >
          <span className="px-4 py-2 rounded-full bg-black/50 text-white text-xs font-bold">{isEn ? 'Click for next color / exit' : 'کلیک کنید برای رنگ بعدی / خروج'}</span>
        </div>
      )}
    </div>
  );
}

/* ========================= 14. REFRESH RATE TEST ========================= */
export function RefreshRateTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [hz, setHz] = useState<number>(60);

  useEffect(() => {
    let frames = 0;
    let start = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      frames++;
      if (now - start >= 500) {
        setHz(Math.round((frames * 1000) / (now - start)));
        frames = 0;
        start = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm text-center space-y-2">
      <div className="text-xs font-bold text-slate-500">{isEn ? 'Detected Live Display Refresh Rate' : 'نرخ نوسازی واقعی صفحه نمایش شما'}</div>
      <div className="text-6xl font-black font-mono text-blue-600">{hz} Hz</div>
    </div>
  );
}

/* ========================= 15. STEREO SOUND TEST ========================= */
export function StereoSoundTest({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const playChannel = (pan: number, freq: number) => {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const panner = ctx.createStereoPanner();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    panner.pan.value = pan;
    gain.gain.value = 0.25;
    osc.connect(panner).connect(gain).connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close(); }, 700);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm flex flex-wrap justify-center gap-4">
      <button type="button" onClick={() => playChannel(-1, 440)} className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-blue-600 text-white text-sm font-bold"><Volume2 className="w-5 h-5" />{isEn ? 'Test Left Channel' : 'تست گوش چپ (Left)'}</button>
      <button type="button" onClick={() => playChannel(0, 520)} className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-emerald-600 text-white text-sm font-bold"><Volume2 className="w-5 h-5" />{isEn ? 'Test Both (Stereo)' : 'تست هر دو کانال (Center)'}</button>
      <button type="button" onClick={() => playChannel(1, 440)} className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-indigo-600 text-white text-sm font-bold"><Volume2 className="w-5 h-5" />{isEn ? 'Test Right Channel' : 'تست گوش راست (Right)'}</button>
    </div>
  );
}

/* ========================= 16. DEVICE & SCREEN INFO ========================= */
export function DeviceScreenInfo({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [info, setInfo] = useState<Array<{ label: string; value: string }>>([]);

  useEffect(() => {
    setInfo([
      { label: isEn ? 'Screen Resolution' : 'رزولوشن صفحه نمایش', value: `${window.screen.width} × ${window.screen.height}` },
      { label: isEn ? 'Viewport Size' : 'ابعاد پنجره مرورگر', value: `${window.innerWidth} × ${window.innerHeight}` },
      { label: isEn ? 'Device Pixel Ratio (DPR)' : 'تراکم پیکسل (DPR)', value: `${window.devicePixelRatio}x` },
      { label: isEn ? 'CPU Cores' : 'تعداد هسته پردازنده', value: String(navigator.hardwareConcurrency || '—') },
      { label: isEn ? 'Language' : 'زبان مرورگر', value: navigator.language },
      { label: isEn ? 'Touch Support' : 'صفحه لمسی', value: navigator.maxTouchPoints > 0 ? 'Yes' : 'No' },
    ]);
  }, [isEn]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {info.map((row) => (
        <div key={row.label} className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">{row.label}</div>
          <div className="text-xl font-black font-mono text-blue-600 mt-1" dir="ltr">{row.value}</div>
        </div>
      ))}
    </div>
  );
}

/* ========================= 17. TRAVEL PACKING LIST ========================= */
export function TravelPackingList({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [items, setItems] = useState([
    { id: '1', label: isEn ? 'ID Card / Passport' : 'کارت ملی / گذرنامه', done: false },
    { id: '2', label: isEn ? 'Phone Charger & Powerbank' : 'شارژر موبایل و پاوربانک', done: false },
    { id: '3', label: isEn ? 'Clothes & Shoes' : 'لباس و کفش مناسب', done: false },
    { id: '4', label: isEn ? 'Personal Medicines' : 'داروهای شخصی و کمک‌های اولیه', done: false },
  ]);
  const [newItem, setNewItem] = useState('');

  const add = () => {
    if (!newItem.trim()) return;
    setItems([...items, { id: String(Date.now()), label: newItem.trim(), done: false }]);
    setNewItem('');
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex gap-2 print:hidden">
        <input value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder={isEn ? 'Add item to pack...' : 'افزودن وسیله جدید...'} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <button type="button" onClick={add} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"><Plus className="w-4 h-4" /></button>
        <button type="button" onClick={() => window.print()} className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"><Printer className="w-4 h-4" /></button>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold">
              <input type="checkbox" checked={item.done} onChange={() => setItems(items.map((x) => x.id === item.id ? { ...x, done: !x.done } : x))} className="w-4 h-4 rounded text-blue-600" />
              <span className={item.done ? 'line-through opacity-50' : ''}>{item.label}</span>
            </label>
            <button type="button" onClick={() => setItems(items.filter((x) => x.id !== item.id))} className="text-rose-500 print:hidden"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 18. SPIN THE WHEEL ========================= */
export function SpinTheWheel({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [entriesText, setEntriesText] = useState(isEn ? 'Ali\nSara\nReza\nMina\nAmir\nNeda' : 'علی\nسارا\nرضا\nمینا\nامیر\nندا');
  const [angle, setAngle] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const items = useMemo(() => entriesText.split('\n').map((s) => s.trim()).filter(Boolean), [entriesText]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || items.length === 0) return;
    const ctx = canvas.getContext('2d')!;
    const cx = 180, cy = 180, r = 170;
    ctx.clearRect(0, 0, 360, 360);
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#e11d48', '#7c3aed', '#06b6d4'];
    const slice = (Math.PI * 2) / items.length;
    items.forEach((label, i) => {
      const start = i * slice;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + slice);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + slice / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px Tahoma, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(label.slice(0, 14), r - 18, 5);
      ctx.restore();
    });
  }, [items]);

  const spin = () => {
    if (items.length === 0) return;
    const extra = 1440 + Math.random() * 1440;
    const nextAngle = angle + extra;
    setAngle(nextAngle);
    const normalized = (360 - (nextAngle % 360)) % 360;
    const idx = Math.floor((normalized / 360) * items.length) % items.length;
    setTimeout(() => setWinner(items[idx]), 2600);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          <div className="w-0 h-0 border-l-8 border-r-8 border-t-[16px] border-l-transparent border-r-transparent border-t-rose-600 mx-auto mb-1" />
          <canvas ref={canvasRef} width={360} height={360} className="w-72 h-72 rounded-full shadow-lg transition-transform duration-[2600ms] ease-out" style={{ transform: `rotate(${angle}deg)` }} />
        </div>
        <button type="button" onClick={spin} className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold shadow-md">
          <RotateCw className="w-4 h-4" />
          <span>{isEn ? 'Spin the Wheel!' : 'چرخاندن گردونه شانس!'}</span>
        </button>
        {winner && <div className="px-5 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-black">🎉 {isEn ? 'Winner:' : 'برنده:'} {winner}</div>}
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-2">{isEn ? 'Participants (one per line):' : 'اسامی شرکت‌کنندگان (هر خط یک نام):'}</label>
        <textarea rows={10} value={entriesText} onChange={(e) => setEntriesText(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
    </div>
  );
}
