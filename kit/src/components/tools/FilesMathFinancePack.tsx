'use client';

import React, { useState, useMemo } from 'react';
import JSZip from 'jszip';
import { Upload, Download, Copy, Check, RefreshCw, Archive, Subtitles } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

const fmt = (n: number, isEn: boolean) => (isEn ? Math.round(n).toLocaleString('en-US') : Math.round(n).toLocaleString('fa-IR'));

/* ========================= 1. IMAGE TO TEXT OCR ========================= */
export function ImageToTextOcr({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [lang, setLang] = useState<'fas' | 'eng' | 'fas+eng'>(isEn ? 'eng' : 'fas+eng');
  const [text, setText] = useState('');
  const [progress, setProgress] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setIsRunning(true);
    setProgress(5);
    setText('');
    setError(null);
    try {
      const Tesseract = await import('tesseract.js');
      const res = await Tesseract.recognize(f, lang, {
        logger: (m) => {
          if (typeof m.progress === 'number') setProgress(Math.round(m.progress * 100));
        },
      });
      setText(res.data.text || '');
    } catch {
      setError(isEn ? 'OCR failed. Ensure internet is available for initial language model load.' : 'خطا در استخراج متن (OCR). برای اولین بار دریافت مدل زبان نیاز به اتصال اینترنت دارد.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <select value={lang} onChange={(e) => setLang(e.target.value as any)} disabled={isRunning} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="fas+eng">{isEn ? 'Persian + English' : 'فارسی + انگلیسی'}</option>
          <option value="fas">{isEn ? 'Persian Only' : 'فقط فارسی'}</option>
          <option value="eng">{isEn ? 'English Only' : 'فقط انگلیسی'}</option>
        </select>
        <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{isEn ? 'Upload Image for OCR' : 'انتخاب عکس برای استخراج متن'}</span>
          <input type="file" accept="image/*" onChange={handleFile} disabled={isRunning} className="hidden" />
        </label>
      </div>

      {isRunning && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-blue-600 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>{isEn ? `Recognizing text (${progress}%)...` : `در حال خواندن متن تصویر (${progress}٪)...`}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

      {text && (
        <div className="space-y-2">
          <div className="flex justify-end">
            <button type="button" onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1600); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy Text' : 'کپی متن')}</span>
            </button>
          </div>
          <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm leading-relaxed" />
        </div>
      )}
    </div>
  );
}

/* ========================= 2. ZIP CREATOR & EXTRACTOR ========================= */
export function ZipTool({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [tab, setTab] = useState<'create' | 'extract'>('create');
  const [filesToZip, setFilesToZip] = useState<File[]>([]);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<Array<{ name: string; url: string; size: number }>>([]);

  const handleCreateZip = async () => {
    if (filesToZip.length === 0) return;
    const zip = new JSZip();
    for (const f of filesToZip) zip.file(f.name, await f.arrayBuffer());
    const blob = await zip.generateAsync({ type: 'blob' });
    setZipUrl(URL.createObjectURL(blob));
  };

  const handleExtractZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const zip = await JSZip.loadAsync(await f.arrayBuffer());
    const out: Array<{ name: string; url: string; size: number }> = [];
    for (const [name, entry] of Object.entries(zip.files)) {
      if (entry.dir) continue;
      const blob = await entry.async('blob');
      out.push({ name, url: URL.createObjectURL(blob), size: blob.size });
    }
    setExtracted(out);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex gap-2">
        <button type="button" onClick={() => setTab('create')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${tab === 'create' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Create ZIP Archive' : 'ساخت فایل ZIP'}</button>
        <button type="button" onClick={() => setTab('extract')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${tab === 'extract' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Open & Extract ZIP' : 'باز کردن فایل ZIP'}</button>
      </div>

      {tab === 'create' ? (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500">
            <Archive className="w-8 h-8 text-blue-600 mb-2" />
            <span className="text-sm font-bold">{isEn ? 'Select files to compress into ZIP' : 'فایل‌ها را برای ساخت آرشیو ZIP انتخاب کنید'}</span>
            <input type="file" multiple onChange={(e) => { setFilesToZip(Array.from(e.target.files || [])); setZipUrl(null); }} className="hidden" />
          </label>
          {filesToZip.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-500">{filesToZip.length} {isEn ? 'file(s) selected' : 'فایل انتخاب شده'}</div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={handleCreateZip} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isEn ? 'Build ZIP' : 'ساخت فایل ZIP'}</button>
                {zipUrl && <a href={zipUrl} download="archive.zip" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"><Download className="w-4 h-4" />{isEn ? 'Download ZIP' : 'دانلود ZIP'}</a>}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500">
            <Upload className="w-8 h-8 text-blue-600 mb-2" />
            <span className="text-sm font-bold">{isEn ? 'Select a .ZIP file to inspect & extract' : 'فایل ZIP را برای مشاهده و استخراج انتخاب کنید'}</span>
            <input type="file" accept=".zip,application/zip" onChange={handleExtractZip} className="hidden" />
          </label>
          {extracted.length > 0 && (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {extracted.map((item) => (
                <div key={item.name} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                  <span className="font-mono truncate">{item.name} ({(item.size / 1024).toFixed(1)} KB)</span>
                  <a href={item.url} download={item.name.split('/').pop()} className="text-blue-600 font-bold hover:underline shrink-0">{isEn ? 'Download' : 'دانلود'}</a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ========================= 3. SUBTITLE SHIFTER & PERSIAN FIXER ========================= */
function shiftSrtTimestamp(ts: string, deltaMs: number): string {
  const m = ts.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/);
  if (!m) return ts;
  const total = Math.max(0, (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4] + deltaMs);
  const hh = String(Math.floor(total / 3600000)).padStart(2, '0');
  const mm = String(Math.floor((total % 3600000) / 60000)).padStart(2, '0');
  const ss = String(Math.floor((total % 60000) / 1000)).padStart(2, '0');
  const ms = String(total % 1000).padStart(3, '0');
  return `${hh}:${mm}:${ss},${ms}`;
}

export function SubtitleShifter({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [rawBytes, setRawBytes] = useState<ArrayBuffer | null>(null);
  const [fileName, setFileName] = useState('subtitle.srt');
  const [encoding, setEncoding] = useState<'utf-8' | 'windows-1256'>('windows-1256');
  const [shiftMs, setShiftMs] = useState<number>(0);

  const processedText = useMemo(() => {
    if (!rawBytes) return '';
    let text = '';
    try {
      text = new TextDecoder(encoding).decode(rawBytes);
    } catch {
      text = new TextDecoder('utf-8').decode(rawBytes);
    }
    if (shiftMs === 0) return text;
    return text.replace(/(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/g, (_, a, b) => `${shiftSrtTimestamp(a, shiftMs)} --> ${shiftSrtTimestamp(b, shiftMs)}`);
  }, [rawBytes, encoding, shiftMs]);

  const downloadSrt = () => {
    const blob = new Blob(['\uFEFF' + processedText], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fixed-${fileName}`;
    a.click();
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-blue-500">
        <Subtitles className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-bold">{rawBytes ? fileName : (isEn ? 'Select an .SRT subtitle file' : 'فایل زیرنویس (.srt) را انتخاب کنید')}</span>
        <input type="file" accept=".srt,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setFileName(f.name); setRawBytes(await f.arrayBuffer()); } }} className="hidden" />
      </label>

      {rawBytes && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Source Encoding (Fix Persian Mojibake):' : 'کدگذاری فایل (رفع خرچنگ‌قورباغه‌ای شدن فارسی):'}</label>
              <select value={encoding} onChange={(e) => setEncoding(e.target.value as any)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                <option value="windows-1256">Windows-1256 (رفع مشکل زیرنویس فارسی قدیمی)</option>
                <option value="utf-8">UTF-8 (استاندارد)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Time Shift (milliseconds, + delay / - earlier):' : 'جابجایی زمان (میلی‌ثانیه؛ مثبت = تاخیر، منفی = جلوتر):'}</label>
              <input type="number" step={100} value={shiftMs} onChange={(e) => setShiftMs(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
            </div>
          </div>
          <textarea rows={7} readOnly value={processedText.slice(0, 2000)} className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono" />
          <button type="button" onClick={downloadSrt} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Fixed UTF-8 SRT' : 'دانلود زیرنویس اصلاح‌شده (UTF-8)'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ========================= 4. SOCIAL SECURITY CALC (IRAN) ========================= */
export function SocialSecurityCalc({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [salary, setSalary] = useState(15000000);
  const [voluntaryRate, setVoluntaryRate] = useState<12 | 14 | 18 | 27>(27);

  const worker7 = salary * 0.07;
  const employer23 = salary * 0.23;
  const total30 = salary * 0.30;
  const voluntary = salary * (voluntaryRate / 100);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Monthly Insurable Salary (Toman):' : 'حقوق مشمول بیمه ماهانه (تومان):'}</label>
          <NumericInput value={salary} onChange={setSalary} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Voluntary / Self-Employed Rate:' : 'نرخ بیمه خویش‌فرما / اختیاری:'}</label>
          <select value={voluntaryRate} onChange={(e) => setVoluntaryRate(Number(e.target.value) as any)} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
            <option value={27}>۲۷٪ (بیمه اختیاری کامل با درمان)</option>
            <option value={18}>۱۸٪ (حرف و مشاغل آزاد کامل)</option>
            <option value={14}>۱۴٪ (بازنشستگی و فوت)</option>
            <option value={12}>۱۲٪ (بازنشستگی)</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200"><div className="text-xs text-amber-700">{isEn ? 'Worker Share (7%)' : 'سهم کارگر (۷٪)'}</div><div className="text-xl font-black font-mono text-amber-600 mt-1">{fmt(worker7, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Employer Share (23%)' : 'سهم کارفرما (۲۳٪)'}</div><div className="text-xl font-black font-mono text-blue-600 mt-1">{fmt(employer23, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800 border border-slate-200"><div className="text-xs text-slate-500">{isEn ? 'Total Mandatory (30%)' : 'جمع بیمه اجباری (۳۰٪)'}</div><div className="text-xl font-black font-mono mt-1">{fmt(total30, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs text-emerald-700">{isEn ? `Voluntary (${voluntaryRate}%)` : `بیمه اختیاری (${voluntaryRate}٪)`}</div><div className="text-xl font-black font-mono text-emerald-600 mt-1">{fmt(voluntary, isEn)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 5. LATE PAYMENT PENALTY ========================= */
export function LatePaymentPenalty({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [debt, setDebt] = useState(100000000);
  const [startIdx, setStartIdx] = useState(1455);
  const [endIdx, setEndIdx] = useState(2620);

  const updated = startIdx > 0 ? debt * (endIdx / startIdx) : debt;
  const penalty = Math.max(0, updated - debt);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Principal Debt (Toman):' : 'اصل مبلغ چک یا طلب (تومان):'}</label><NumericInput value={debt} onChange={setDebt} unit={isEn ? 'Toman' : 'تومان'} /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Due Date CPI Index:' : 'شاخص تورم زمان سررسید:'}</label><input type="number" step="0.1" value={startIdx} onChange={(e) => setStartIdx(Math.max(0.1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Payment Date CPI Index:' : 'شاخص تورم زمان پرداخت:'}</label><input type="number" step="0.1" value={endIdx} onChange={(e) => setEndIdx(Math.max(0.1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200"><div className="text-xs text-rose-700">{isEn ? 'Late Payment Damages' : 'خسارت تأخیر تأدیه'}</div><div className="text-3xl font-black font-mono text-rose-600 mt-1">{fmt(penalty, isEn)}</div></div>
        <div className="p-6 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Total Payable (Principal + Damages)' : 'مجموع قابل پرداخت (اصل + خسارت)'}</div><div className="text-3xl font-black font-mono text-blue-600 mt-1">{fmt(updated, isEn)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 6. HOUSING LOAN (TASEH) CALC ========================= */
export function HousingLoanCalc({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [loanAmount, setLoanAmount] = useState(800000000);
  const [bondPrice, setBondPrice] = useState(110000);
  const [rate, setRate] = useState(22.5);
  const [years, setYears] = useState(12);

  const bondsNeeded = Math.ceil(loanAmount / 500000);
  const totalBondCost = bondsNeeded * bondPrice;
  const r = rate / 100 / 12;
  const n = years * 12;
  const monthly = (loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Housing Loan Amount:' : 'مبلغ وام مسکن (تومان):'}</label><NumericInput value={loanAmount} onChange={setLoanAmount} unit={isEn ? 'Toman' : 'تومان'} /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Each Taseh Bond Price:' : 'قیمت هر برگ اوراق تسه:'}</label><NumericInput value={bondPrice} onChange={setBondPrice} unit={isEn ? 'Toman' : 'تومان'} /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Interest Rate (%):' : 'نرخ سود سالانه (٪):'}</label><input type="number" step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Duration (Years):' : 'مدت بازپرداخت (سال):'}</label><input type="number" min={1} max={20} value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200"><div className="text-xs text-amber-700">{isEn ? 'Bonds Required (500k each)' : 'تعداد اوراق تسه مورد نیاز'}</div><div className="text-2xl font-black font-mono text-amber-600 mt-1">{fmt(bondsNeeded, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200"><div className="text-xs text-rose-700">{isEn ? 'Upfront Bond Purchase Cost' : 'هزینه نقدی خرید اوراق'}</div><div className="text-2xl font-black font-mono text-rose-600 mt-1">{fmt(totalBondCost, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Monthly Installment' : 'قسط ماهانه وام'}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1">{fmt(monthly, isEn)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 7. BREAK-EVEN CALCULATOR ========================= */
export function BreakEvenCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [fixedCost, setFixedCost] = useState(50000000);
  const [unitPrice, setUnitPrice] = useState(600000);
  const [unitCost, setUnitCost] = useState(350000);

  const contribution = unitPrice - unitCost;
  const units = contribution > 0 ? Math.ceil(fixedCost / contribution) : 0;
  const revenue = units * unitPrice;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Monthly Fixed Costs:' : 'هزینه‌های ثابت ماهانه (اجاره، حقوق...):'}</label><NumericInput value={fixedCost} onChange={setFixedCost} unit={isEn ? 'Toman' : 'تومان'} /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Selling Price per Unit:' : 'قیمت فروش هر واحد:'}</label><NumericInput value={unitPrice} onChange={setUnitPrice} unit={isEn ? 'Toman' : 'تومان'} /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Variable Cost per Unit:' : 'هزینه متغیر هر واحد:'}</label><NumericInput value={unitCost} onChange={setUnitCost} unit={isEn ? 'Toman' : 'تومان'} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <div className="p-6 rounded-3xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs text-blue-700">{isEn ? 'Break-Even Units to Sell' : 'تعداد فروش لازم برای سربه‌سر شدن'}</div><div className="text-3xl font-black font-mono text-blue-600 mt-1">{fmt(units, isEn)}</div></div>
        <div className="p-6 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs text-emerald-700">{isEn ? 'Break-Even Revenue' : 'فروش ریالی/تومانی نقطه سربه‌سر'}</div><div className="text-3xl font-black font-mono text-emerald-600 mt-1">{fmt(revenue, isEn)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 8. SALARY CONVERTER ========================= */
export function SalaryConverter({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [monthly, setMonthly] = useState(25000000);
  const [hoursPerWeek, setHoursPerWeek] = useState(44);

  const yearly = monthly * 12;
  const daily = monthly / 30;
  const hourly = monthly / ((hoursPerWeek / 7) * 30);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Monthly Salary:' : 'حقوق ماهانه (تومان):'}</label><NumericInput value={monthly} onChange={setMonthly} unit={isEn ? 'Toman' : 'تومان'} /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Work Hours / Week:' : 'ساعت کار هفتگی:'}</label><input type="number" min={1} max={100} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Math.max(1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="p-5 rounded-3xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-blue-700">{isEn ? 'Hourly Rate' : 'دستمزد ساعتی'}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1">{fmt(hourly, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-emerald-700">{isEn ? 'Daily Rate' : 'دستمزد روزانه'}</div><div className="text-2xl font-black font-mono text-emerald-600 mt-1">{fmt(daily, isEn)}</div></div>
        <div className="p-5 rounded-3xl bg-indigo-50 dark:bg-indigo-950/30"><div className="text-xs text-indigo-700">{isEn ? 'Annual Total' : 'جمع درآمد سالانه'}</div><div className="text-2xl font-black font-mono text-indigo-600 mt-1">{fmt(yearly, isEn)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 9. QUADRATIC SOLVER ========================= */
export function QuadraticSolver({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [a, setA] = useState(1);
  const [b, setB] = useState(-5);
  const [c, setC] = useState(6);

  const delta = b * b - 4 * a * c;
  let solution = '';
  if (a === 0) {
    solution = b !== 0 ? `x = ${(-c / b).toFixed(4)}` : isEn ? 'No unique solution' : 'معادله نامعتبر است';
  } else if (delta > 0) {
    const x1 = (-b + Math.sqrt(delta)) / (2 * a);
    const x2 = (-b - Math.sqrt(delta)) / (2 * a);
    solution = `x₁ = ${Number(x1.toFixed(4))} , x₂ = ${Number(x2.toFixed(4))}`;
  } else if (delta === 0) {
    solution = `x = ${Number((-b / (2 * a)).toFixed(4))}`;
  } else {
    const real = (-b / (2 * a)).toFixed(3);
    const imag = (Math.sqrt(-delta) / (2 * Math.abs(a))).toFixed(3);
    solution = `x₁ = ${real} + ${imag}i , x₂ = ${real} - ${imag}i`;
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="text-center font-mono text-sm font-bold text-slate-500" dir="ltr">ax² + bx + c = 0</div>
      <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
        {[{ k: 'a', v: a, set: setA }, { k: 'b', v: b, set: setB }, { k: 'c', v: c, set: setC }].map((item) => (
          <div key={item.k}>
            <label className="block text-xs font-mono font-bold text-center mb-1">{item.k}</label>
            <input type="number" step="any" value={item.v} onChange={(e) => item.set(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono font-bold" />
          </div>
        ))}
      </div>
      <div className="p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 text-center space-y-1">
        <div className="text-xs font-mono text-slate-500" dir="ltr">Δ = {delta}</div>
        <div className="text-xl font-black font-mono text-blue-600" dir="ltr">{solution}</div>
      </div>
    </div>
  );
}

/* ========================= 10. GEOMETRY CALCULATOR ========================= */
export function GeometryCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [shape, setShape] = useState<'circle' | 'rectangle' | 'triangle' | 'sphere' | 'cylinder'>('circle');
  const [v1, setV1] = useState(10);
  const [v2, setV2] = useState(6);

  let primary = 0, secondary = 0, label1 = '', label2 = '';
  if (shape === 'circle') {
    primary = Math.PI * v1 * v1; secondary = 2 * Math.PI * v1;
    label1 = isEn ? 'Area' : 'مساحت'; label2 = isEn ? 'Circumference' : 'محیط';
  } else if (shape === 'rectangle') {
    primary = v1 * v2; secondary = 2 * (v1 + v2);
    label1 = isEn ? 'Area' : 'مساحت'; label2 = isEn ? 'Perimeter' : 'محیط';
  } else if (shape === 'triangle') {
    primary = 0.5 * v1 * v2; secondary = Math.hypot(v1, v2);
    label1 = isEn ? 'Area (½×b×h)' : 'مساحت'; label2 = isEn ? 'Hypotenuse (if right)' : 'وتر (در حالت قائم)';
  } else if (shape === 'sphere') {
    primary = (4 / 3) * Math.PI * v1 ** 3; secondary = 4 * Math.PI * v1 ** 2;
    label1 = isEn ? 'Volume' : 'حجم کره'; label2 = isEn ? 'Surface Area' : 'مساحت رویه';
  } else {
    primary = Math.PI * v1 * v1 * v2; secondary = 2 * Math.PI * v1 * (v1 + v2);
    label1 = isEn ? 'Volume' : 'حجم استوانه'; label2 = isEn ? 'Total Surface Area' : 'مساحت کل';
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <select value={shape} onChange={(e) => setShape(e.target.value as any)} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          <option value="circle">{isEn ? 'Circle (r)' : 'دایره (شعاع r)'}</option>
          <option value="rectangle">{isEn ? 'Rectangle (w, h)' : 'مستطیل (طول و عرض)'}</option>
          <option value="triangle">{isEn ? 'Triangle (base, height)' : 'مثلث (قاعده و ارتفاع)'}</option>
          <option value="sphere">{isEn ? 'Sphere (r)' : 'کره (شعاع r)'}</option>
          <option value="cylinder">{isEn ? 'Cylinder (r, h)' : 'استوانه (شعاع و ارتفاع)'}</option>
        </select>
        <input type="number" min={0} value={v1} onChange={(e) => setV1(Math.max(0, Number(e.target.value)))} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" />
        {(shape === 'rectangle' || shape === 'triangle' || shape === 'cylinder') && (
          <input type="number" min={0} value={v2} onChange={(e) => setV2(Math.max(0, Number(e.target.value)))} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold" />
        )}
      </div>
      <div className="grid grid-cols-2 gap-4 text-center">
        <div className="p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-blue-700">{label1}</div><div className="text-2xl font-black font-mono text-blue-600 mt-1">{primary.toFixed(2)}</div></div>
        <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-emerald-700">{label2}</div><div className="text-2xl font-black font-mono text-emerald-600 mt-1">{secondary.toFixed(2)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 11. STATISTICS CALCULATOR ========================= */
export function StatisticsCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [input, setInput] = useState('12, 15, 18, 18, 20, 24, 30');

  const nums = input.split(/[\s,،]+/).map(Number).filter((n) => !isNaN(n)).sort((a, b) => a - b);
  const count = nums.length;
  const sum = nums.reduce((s, n) => s + n, 0);
  const mean = count ? sum / count : 0;
  const median = count ? (count % 2 ? nums[(count - 1) / 2] : (nums[count / 2 - 1] + nums[count / 2]) / 2) : 0;
  const variance = count ? nums.reduce((s, n) => s + (n - mean) ** 2, 0) / count : 0;
  const stdDev = Math.sqrt(variance);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <textarea rows={3} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} placeholder="10, 20, 30, 40" className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-slate-500">{isEn ? 'Mean' : 'میانگین'}</div><div className="text-xl font-black font-mono text-blue-600">{mean.toFixed(2)}</div></div>
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-slate-500">{isEn ? 'Median' : 'میانه'}</div><div className="text-xl font-black font-mono text-emerald-600">{median.toFixed(2)}</div></div>
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30"><div className="text-xs text-slate-500">{isEn ? 'Std Dev (σ)' : 'انحراف معیار'}</div><div className="text-xl font-black font-mono text-amber-600">{stdDev.toFixed(2)}</div></div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800"><div className="text-xs text-slate-500">{isEn ? 'Count / Sum' : 'تعداد / جمع'}</div><div className="text-xl font-black font-mono">{count} / {sum.toFixed(1)}</div></div>
      </div>
    </div>
  );
}

/* ========================= 12. PRIME, GCD & LCM ========================= */
function gcd(a: number, b: number): number { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

export function PrimeGcdLcm({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [n1, setN1] = useState(24);
  const [n2, setN2] = useState(36);
  const g = gcd(n1, n2);
  const l = g ? Math.abs((n1 * n2) / g) : 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'First Integer' : 'عدد اول'}</label><input type="number" value={n1} onChange={(e) => setN1(Math.trunc(Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center" /></div>
        <div><label className="text-xs font-bold text-slate-500 block mb-1">{isEn ? 'Second Integer' : 'عدد دوم'}</label><input type="number" value={n2} onChange={(e) => setN2(Math.trunc(Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-slate-500">{isEn ? 'GCD' : 'بزرگ‌ترین مقسوم‌علیه مشترک (ب.م.م)'}</div><div className="text-2xl font-black font-mono text-blue-600">{g}</div></div>
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-slate-500">{isEn ? 'LCM' : 'کوچک‌ترین مضرب مشترک (ک.م.م)'}</div><div className="text-2xl font-black font-mono text-emerald-600">{l}</div></div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800"><div className="text-xs text-slate-500">{isEn ? 'Prime Check' : 'بررسی عدد اول'}</div><div className="text-sm font-bold mt-2">{n1}: {isPrime(n1) ? '✓' : '✗'} | {n2}: {isPrime(n2) ? '✓' : '✗'}</div></div>
      </div>
    </div>
  );
}

/* ========================= 13. FRACTION CALCULATOR ========================= */
export function FractionCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [num, setNum] = useState(18);
  const [den, setDen] = useState(24);
  const safeDen = den === 0 ? 1 : den;
  const g = gcd(num, safeDen) || 1;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-center gap-3" dir="ltr">
        <input type="number" value={num} onChange={(e) => setNum(Math.trunc(Number(e.target.value)))} className="w-28 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono font-bold" />
        <span className="text-2xl font-black">/</span>
        <input type="number" value={den} onChange={(e) => setDen(Math.trunc(Number(e.target.value)))} className="w-28 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono font-bold" />
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-slate-500">{isEn ? 'Simplified' : 'کسر ساده‌شده'}</div><div className="text-2xl font-black font-mono text-blue-600" dir="ltr">{num / g} / {safeDen / g}</div></div>
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-slate-500">{isEn ? 'Decimal' : 'مقدار اعشاری'}</div><div className="text-2xl font-black font-mono text-emerald-600">{(num / safeDen).toFixed(4)}</div></div>
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30"><div className="text-xs text-slate-500">{isEn ? 'Percentage' : 'درصد'}</div><div className="text-2xl font-black font-mono text-amber-600">{((num / safeDen) * 100).toFixed(2)}%</div></div>
      </div>
    </div>
  );
}
