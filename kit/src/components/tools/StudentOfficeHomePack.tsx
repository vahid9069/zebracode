'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Printer, Download, Plus, Trash2, RotateCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';
import { CloudDocBar } from '@/components/CloudDocBar';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

/* ========================= 1. EXAM PERCENTAGE ========================= */
export function ExamPercentage({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [total, setTotal] = useState(30);
  const [correct, setCorrect] = useState(21);
  const [wrong, setWrong] = useState(6);
  const [negative, setNegative] = useState(true);

  const blank = Math.max(0, total - correct - wrong);
  const score = negative ? ((correct * 3 - wrong) / (Math.max(1, total) * 3)) * 100 : (correct / Math.max(1, total)) * 100;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Total Questions:' : 'تعداد کل سوالات:'}</label>
            <input type="number" min={1} value={total} onChange={(e) => setTotal(Math.max(1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
          </div>
          <div>
            <label className="block text-xs font-bold text-emerald-600 mb-1">{isEn ? 'Correct Answers:' : 'تعداد پاسخ درست:'}</label>
            <input type="number" min={0} max={total} value={correct} onChange={(e) => setCorrect(Math.max(0, Math.min(total, Number(e.target.value))))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
          </div>
          <div>
            <label className="block text-xs font-bold text-rose-600 mb-1">{isEn ? 'Wrong Answers:' : 'تعداد پاسخ غلط:'}</label>
            <input type="number" min={0} max={total - correct} value={wrong} onChange={(e) => setWrong(Math.max(0, Math.min(total - correct, Number(e.target.value))))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input type="checkbox" checked={negative} onChange={(e) => setNegative(e.target.checked)} className="rounded text-blue-600" />
          <span>{isEn ? 'Apply Negative Marking (3 wrong = -1 correct)' : 'اعمال نمره منفی کنکور (هر ۳ غلط = ۱ درست منفی)'}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
          <div className="text-xs font-bold text-blue-700">{isEn ? 'Final Percentage' : 'درصد نهایی آزمون'}</div>
          <div className="mt-2 text-4xl font-black font-mono text-blue-600" dir="ltr">{score.toFixed(2)}%</div>
        </div>
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 text-center">
          <div className="text-xs font-bold text-slate-500">{isEn ? 'Unanswered (Blank)' : 'تعداد سوالات نزده'}</div>
          <div className="mt-2 text-4xl font-black font-mono">{blank}</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 2. RESUME BUILDER ========================= */
export function ResumeBuilder({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [name, setName] = useState(isEn ? 'Ali Rezaei' : 'علی رضایی');
  const [role, setRole] = useState(isEn ? 'Frontend Developer' : 'توسعه‌دهنده فرانت‌اند');
  const [contact, setContact] = useState('ali@example.com | 09123456789 | Tehran');
  const [summary, setSummary] = useState(isEn ? 'Experienced web developer focused on clean UI and fast performance.' : 'توسعه‌دهنده وب با تجربه در طراحی رابط‌های کاربری سریع و واکنش‌گرا.');
  const [experience, setExperience] = useState(isEn ? 'Senior Developer — Tech Co (2023–Present)\nBuilt scalable web apps.' : 'توسعه‌دهنده ارشد — شرکت فناوری (۱۴۰۱ تا اکنون)\nطراحی و پیاده‌سازی سامانه‌های تحت وب.');
  const [education, setEducation] = useState(isEn ? 'B.Sc. Computer Engineering — University of Tehran' : 'کارشناسی مهندسی کامپیوتر — دانشگاه تهران');
  const [skills, setSkills] = useState('React, TypeScript, Next.js, Tailwind CSS, Git');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('zc_resume_draft') || 'null');
      if (saved && typeof saved === 'object') {
        if (saved.name) setName(saved.name);
        if (saved.role) setRole(saved.role);
        if (saved.contact) setContact(saved.contact);
        if (saved.summary) setSummary(saved.summary);
        if (saved.experience) setExperience(saved.experience);
        if (saved.education) setEducation(saved.education);
        if (saved.skills) setSkills(saved.skills);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('zc_resume_draft', JSON.stringify({ name, role, contact, summary, experience, education, skills }));
    } catch { /* ignore */ }
  }, [name, role, contact, summary, experience, education, skills]);

  return (
    <div className="space-y-4">
      <CloudDocBar
        toolSlug="resume-builder"
        locale={locale}
        defaultTitle={name || (isEn ? 'My Resume' : 'رزومه من')}
        getPayload={() => ({ name, role, contact, summary, experience, education, skills })}
        onLoadPayload={(p) => {
          if (typeof p.name === 'string') setName(p.name);
          if (typeof p.role === 'string') setRole(p.role);
          if (typeof p.contact === 'string') setContact(p.contact);
          if (typeof p.summary === 'string') setSummary(p.summary);
          if (typeof p.experience === 'string') setExperience(p.experience);
          if (typeof p.education === 'string') setEducation(p.education);
          if (typeof p.skills === 'string') setSkills(p.skills);
        }}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-3 print:hidden">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={isEn ? 'Full Name' : 'نام و نام خانوادگی'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={role} onChange={(e) => setRole(e.target.value)} placeholder={isEn ? 'Job Title' : 'عنوان شغلی'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder={isEn ? 'Email | Phone | City' : 'ایمیل | موبایل | شهر'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={isEn ? 'Summary' : 'خلاصه درباره من'} className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <textarea rows={4} value={experience} onChange={(e) => setExperience(e.target.value)} placeholder={isEn ? 'Work Experience' : 'سوابق شغلی'} className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input value={education} onChange={(e) => setEducation(e.target.value)} placeholder={isEn ? 'Education' : 'تحصیلات'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder={isEn ? 'Skills (comma separated)' : 'مهارت‌ها (جداشده با ویرگول)'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <button type="button" onClick={() => window.print()} className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-blue-600 text-white text-xs font-bold">
          <Printer className="w-4 h-4" />
          <span>{isEn ? 'Print / Save as PDF' : 'چاپ / ذخیره به صورت PDF'}</span>
        </button>
      </div>

      <div className="lg:col-span-7 bg-white text-slate-900 border border-slate-200 rounded-3xl p-8 shadow-sm space-y-5">
        <div className="border-b-2 border-blue-600 pb-4">
          <h2 className="text-2xl font-black">{name}</h2>
          <div className="text-sm font-bold text-blue-600 mt-0.5">{role}</div>
          <div className="text-xs text-slate-500 mt-1">{contact}</div>
        </div>
        <div>
          <h3 className="text-xs font-black uppercase text-slate-400 mb-1">{isEn ? 'Profile' : 'درباره من'}</h3>
          <p className="text-xs leading-relaxed whitespace-pre-line">{summary}</p>
        </div>
        <div>
          <h3 className="text-xs font-black uppercase text-slate-400 mb-1">{isEn ? 'Experience' : 'سوابق شغلی'}</h3>
          <p className="text-xs leading-relaxed whitespace-pre-line">{experience}</p>
        </div>
        <div>
          <h3 className="text-xs font-black uppercase text-slate-400 mb-1">{isEn ? 'Education' : 'تحصیلات'}</h3>
          <p className="text-xs">{education}</p>
        </div>
        <div>
          <h3 className="text-xs font-black uppercase text-slate-400 mb-2">{isEn ? 'Skills' : 'مهارت‌ها'}</h3>
          <div className="flex flex-wrap gap-1.5">
            {skills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => (
              <span key={s} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">{s}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

/* ========================= 3. WEEKLY SCHEDULE ========================= */
export function WeeklySchedule({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const days = isEn ? ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'] : ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه'];
  const slots = ['08:00 - 10:00', '10:00 - 12:00', '14:00 - 16:00', '16:00 - 18:00'];
  const [cells, setCells] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('zc_weekly_schedule') || 'null');
      if (saved && typeof saved === 'object') setCells(saved);
    } catch { /* ignore */ }
  }, []);

  const updateCell = (key: string, val: string) => {
    const next = { ...cells, [key]: val };
    setCells(next);
    try { localStorage.setItem('zc_weekly_schedule', JSON.stringify(next)); } catch { /* ignore */ }
  };

  return (
    <div className="space-y-4">
      <CloudDocBar
        toolSlug="weekly-schedule"
        locale={locale}
        defaultTitle={isEn ? 'My Weekly Schedule' : 'برنامه هفتگی من'}
        getPayload={() => ({ cells })}
        onLoadPayload={(p) => { if (p.cells && typeof p.cells === 'object') setCells(p.cells); }}
      />
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex justify-end print:hidden">
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
          <Printer className="w-4 h-4" />
          <span>{isEn ? 'Print / Save PDF' : 'چاپ / ذخیره PDF'}</span>
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="p-2.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">{isEn ? 'Time' : 'ساعت'}</th>
              {days.map((d) => <th key={d} className="p-2.5 border border-slate-200 dark:border-slate-700 bg-blue-50/70 dark:bg-blue-950/30 font-bold">{d}</th>)}
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => (
              <tr key={slot}>
                <td className="p-2 border border-slate-200 dark:border-slate-700 font-mono text-center bg-slate-50 dark:bg-slate-800" dir="ltr">{slot}</td>
                {days.map((d) => {
                  const key = `${d}-${slot}`;
                  return (
                    <td key={key} className="p-1.5 border border-slate-200 dark:border-slate-700">
                      <input
                        type="text"
                        value={cells[key] || ''}
                        onChange={(e) => updateCell(key, e.target.value)}
                        placeholder="—"
                        className="w-full px-2 py-2 bg-transparent text-center text-xs font-semibold focus:outline-none focus:bg-blue-50/50 dark:focus:bg-blue-950/30 rounded-lg"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
}

/* ========================= 4. RECEIPT GENERATOR ========================= */
export function ReceiptGenerator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [payer, setPayer] = useState(isEn ? 'John Doe' : 'آقای محمد احمدی');
  const [receiver, setReceiver] = useState(isEn ? 'ZebraCode Studio' : 'فروشگاه زبراکد');
  const [amount, setAmount] = useState(5000000);
  const [reason, setReason] = useState(isEn ? 'Web Design Advance Payment' : 'بابت پیش‌پرداخت طراحی وب‌سایت');
  const [dateStr, setDateStr] = useState('1404/09/21');

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4 print:hidden">
        <input value={payer} onChange={(e) => setPayer(e.target.value)} placeholder={isEn ? 'Received From' : 'پرداخت‌کننده'} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={receiver} onChange={(e) => setReceiver(e.target.value)} placeholder={isEn ? 'Receiver Name' : 'دریافت‌کننده'} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <NumericInput value={amount} onChange={setAmount} unit={isEn ? 'Toman' : 'تومان'} />
        <input value={dateStr} onChange={(e) => setDateStr(e.target.value)} placeholder={isEn ? 'Date' : 'تاریخ'} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={isEn ? 'Description / Purpose' : 'بابت'} className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <button type="button" onClick={() => window.print()} className="sm:col-span-2 inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-blue-600 text-white text-xs font-bold">
          <Printer className="w-4 h-4" />
          <span>{isEn ? 'Print Official Receipt' : 'چاپ / ذخیره PDF رسید'}</span>
        </button>
      </div>

      <div className="bg-white text-slate-900 border-2 border-slate-800 rounded-3xl p-8 max-w-2xl mx-auto space-y-5">
        <div className="flex justify-between items-center border-b border-slate-300 pb-3">
          <h3 className="text-lg font-black">{isEn ? 'PAYMENT RECEIPT' : 'رسید دریافت وجه'}</h3>
          <span className="text-xs font-mono">{isEn ? 'Date:' : 'تاریخ:'} {dateStr}</span>
        </div>
        <p className="text-sm leading-8">
          {isEn
            ? `Received from ${payer} the sum of ${amount.toLocaleString('en-US')} Toman for: ${reason}.`
            : `بدین‌وسیله گواهی می‌شود مبلغ ${amount.toLocaleString('fa-IR')} تومان از ${payer} بابت «${reason}» توسط ${receiver} دریافت گردید.`}
        </p>
        <div className="grid grid-cols-2 gap-8 pt-8 text-xs text-center">
          <div className="border-t border-slate-400 pt-2">{isEn ? 'Payer Signature' : 'امضای پرداخت‌کننده'} ({payer})</div>
          <div className="border-t border-slate-400 pt-2">{isEn ? 'Receiver Signature' : 'امضای دریافت‌کننده'} ({receiver})</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 5. BUSINESS CARD MAKER ========================= */
export function BusinessCardMaker({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [name, setName] = useState(isEn ? 'Sara Karimi' : 'سارا کریمی');
  const [title, setTitle] = useState(isEn ? 'Product Designer' : 'طراح محصول');
  const [phone, setPhone] = useState('09123456789');
  const [website, setWebsite] = useState('https://zebracode.ir');
  const [theme, setTheme] = useState('#0f172a');
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    (async () => {
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = 1050;
      canvas.height = 600;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = theme;
      ctx.fillRect(0, 0, 1050, 600);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, 0, 28, 600);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px Tahoma, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(name, 80, 180);
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 30px Tahoma, sans-serif';
      ctx.fillText(title, 80, 240);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '26px monospace';
      ctx.fillText(phone, 80, 420);
      ctx.fillText(website, 80, 470);

      try {
        const qrData = await QRCode.toDataURL(website || phone, { width: 220, margin: 1 });
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(760, 190, 220, 220);
          ctx.drawImage(img, 760, 190, 220, 220);
          setCardUrl(canvas.toDataURL('image/png'));
        };
        img.src = qrData;
      } catch {
        setCardUrl(canvas.toDataURL('image/png'));
      }
    })();
  }, [name, title, phone, website, theme]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={isEn ? 'Name' : 'نام'} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isEn ? 'Title' : 'سمت شغلی'} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" placeholder="0912..." className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono" />
        <input value={website} onChange={(e) => setWebsite(e.target.value)} dir="ltr" placeholder="https://..." className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono" />
        <input type="color" value={theme} onChange={(e) => setTheme(e.target.value)} className="w-full h-9 rounded-xl border cursor-pointer" />
      </div>
      {cardUrl && (
        <div className="text-center space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cardUrl} alt="Business card" className="max-w-lg w-full mx-auto rounded-2xl shadow-lg" />
          <a href={cardUrl} download="business-card.png" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Download className="w-4 h-4" />
            <span>{isEn ? 'Download Card (PNG)' : 'دانلود کارت ویزیت (PNG)'}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/* ========================= 6. FLASHCARDS ========================= */
export function Flashcards({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [cards, setCards] = useState<Array<{ q: string; a: string }>>([
    { q: 'Ephemeral', a: isEn ? 'Lasting for a very short time' : 'زودگذر و موقتی' },
    { q: 'Resilient', a: isEn ? 'Able to recover quickly from difficulties' : 'انعطاف‌پذیر و مقاوم' },
  ]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');

  const add = () => {
    if (!newQ.trim() || !newA.trim()) return;
    setCards([...cards, { q: newQ.trim(), a: newA.trim() }]);
    setNewQ('');
    setNewA('');
  };

  const current = cards[idx] || cards[0];

  return (
    <div className="space-y-6">
      <div
        onClick={() => setFlipped(!flipped)}
        className="cursor-pointer p-10 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-center shadow-lg space-y-3 select-none min-h-52 flex flex-col items-center justify-center"
      >
        <span className="text-[11px] uppercase tracking-wider opacity-80">{flipped ? (isEn ? 'Answer (Click to flip)' : 'پاسخ (برای برگرداندن کلیک کنید)') : (isEn ? 'Question (Click to reveal)' : 'سوال / لغت (برای دیدن پاسخ کلیک کنید)')}</span>
        <div className="text-2xl sm:text-3xl font-black">{flipped ? current?.a : current?.q}</div>
        <span className="text-xs opacity-75">{idx + 1} / {cards.length}</span>
      </div>

      <div className="flex justify-center gap-3">
        <button type="button" onClick={() => { setIdx((idx - 1 + cards.length) % cards.length); setFlipped(false); }} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"><ChevronRight className="w-5 h-5" /></button>
        <button type="button" onClick={() => setFlipped(!flipped)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5"><RotateCw className="w-4 h-4" />{isEn ? 'Flip' : 'برگرداندن'}</button>
        <button type="button" onClick={() => { setIdx((idx + 1) % cards.length); setFlipped(false); }} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"><ChevronLeft className="w-5 h-5" /></button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder={isEn ? 'Front (Word / Question)' : 'روی کارت (لغت / سوال)'} className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <input value={newA} onChange={(e) => setNewA(e.target.value)} placeholder={isEn ? 'Back (Meaning / Answer)' : 'پشت کارت (معنی / پاسخ)'} className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        <button type="button" onClick={add} className="sm:col-span-2 inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"><Plus className="w-4 h-4" />{isEn ? 'Add' : 'افزودن'}</button>
      </div>
    </div>
  );
}

/* ========================= 7. COOKING CONVERTER ========================= */
const INGREDIENTS: Record<string, { fa: string; en: string; gramsPerCup: number }> = {
  flour: { fa: 'آرد سفید', en: 'All-Purpose Flour', gramsPerCup: 125 },
  sugar: { fa: 'شکر', en: 'Granulated Sugar', gramsPerCup: 200 },
  rice: { fa: 'برنج خام', en: 'Uncooked Rice', gramsPerCup: 185 },
  butter: { fa: 'کره', en: 'Butter', gramsPerCup: 227 },
  oil: { fa: 'روغن مایع', en: 'Vegetable Oil', gramsPerCup: 218 },
  milk: { fa: 'شیر / آب', en: 'Milk / Water', gramsPerCup: 240 },
};

export function CookingConverter({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [ing, setIng] = useState('flour');
  const [cups, setCups] = useState(1.5);
  const item = INGREDIENTS[ing];
  const grams = cups * item.gramsPerCup;
  const tbsp = cups * 16;
  const ml = cups * 240;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select value={ing} onChange={(e) => setIng(e.target.value)} className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
          {Object.entries(INGREDIENTS).map(([k, v]) => <option key={k} value={k}>{isEn ? v.en : v.fa}</option>)}
        </select>
        <input type="number" step="0.25" min={0} value={cups} onChange={(e) => setCups(Math.max(0, Number(e.target.value)))} className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-slate-500">{isEn ? 'Grams' : 'گرم'}</div><div className="text-2xl font-black font-mono text-blue-600">{Math.round(grams)} g</div></div>
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-slate-500">{isEn ? 'Tablespoons' : 'قاشق غذاخوری'}</div><div className="text-2xl font-black font-mono text-emerald-600">{tbsp.toFixed(1)}</div></div>
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30"><div className="text-xs text-slate-500">{isEn ? 'Milliliters' : 'میلی‌لیتر'}</div><div className="text-2xl font-black font-mono text-amber-600">{Math.round(ml)} ml</div></div>
      </div>
    </div>
  );
}

/* ========================= 8. ELECTRICITY CALCULATOR ========================= */
export function ElectricityCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [watts, setWatts] = useState(2000);
  const [hoursPerDay, setHoursPerDay] = useState(4);
  const [tariff, setTariff] = useState(350);

  const monthlyKwh = (watts * hoursPerDay * 30) / 1000;
  const monthlyCost = Math.round(monthlyKwh * tariff);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Appliance Power (Watts):' : 'توان دستگاه (وات):'}</label><input type="number" value={watts} onChange={(e) => setWatts(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Hours Used per Day:' : 'ساعت استفاده در روز:'}</label><input type="number" step="0.5" max={24} value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" /></div>
        <div><label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Cost per kWh (Toman):' : 'تعرفه هر کیلووات‌ساعت (تومان):'}</label><NumericInput value={tariff} onChange={setTariff} unit={isEn ? 'Toman' : 'تومان'} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200"><div className="text-xs font-bold text-blue-700">{isEn ? 'Monthly Consumption' : 'مصرف ماهانه برق'}</div><div className="mt-2 text-3xl font-black font-mono text-blue-600">{monthlyKwh.toFixed(1)} kWh</div></div>
        <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200"><div className="text-xs font-bold text-emerald-700">{isEn ? 'Estimated Monthly Cost' : 'برآورد هزینه ماهانه'}</div><div className="mt-2 text-3xl font-black font-mono text-emerald-600">{isEn ? monthlyCost.toLocaleString('en-US') : monthlyCost.toLocaleString('fa-IR')}</div></div>
      </div>
    </div>
  );
}

/* ========================= 9. AC BTU CALCULATOR ========================= */
export function AcBtuCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [area, setArea] = useState(35);
  const [topFloor, setTopFloor] = useState(false);
  const [sunny, setSunny] = useState(true);

  const rawBtu = area * 500 * (topFloor ? 1.15 : 1) * (sunny ? 1.1 : 1);
  const standardUnits = [9000, 12000, 18000, 24000, 30000, 36000];
  const recommended = standardUnits.find((u) => u >= rawBtu) || 36000;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Room Area (m²):' : 'متراژ اتاق یا سالن (مترمربع):'}</label>
          <input type="number" min={5} value={area} onChange={(e) => setArea(Math.max(5, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
        </div>
        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={topFloor} onChange={(e) => setTopFloor(e.target.checked)} />{isEn ? 'Top Floor (Under Roof)' : 'طبقه آخر (پشت‌بام)'}</label>
        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={sunny} onChange={(e) => setSunny(e.target.checked)} />{isEn ? 'Direct Sunlight / Warm Climate' : 'آفتاب‌گیر یا منطقه گرمسیر'}</label>
      </div>
      <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
        <div className="text-xs font-bold text-blue-700">{isEn ? 'Recommended AC Capacity' : 'ظرفیت پیشنهادی کولر گازی'}</div>
        <div className="mt-2 text-3xl font-black font-mono text-blue-600">{recommended.toLocaleString()} BTU</div>
        <div className="text-xs text-slate-500 mt-1">{isEn ? `Calculated requirement: ${Math.round(rawBtu).toLocaleString()} BTU` : `نیاز محاسبه‌شده: ${Math.round(rawBtu).toLocaleString('fa-IR')} BTU`}</div>
      </div>
    </div>
  );
}

/* ========================= 10. TV DISTANCE CALCULATOR ========================= */
export function TvDistanceCalc({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [inches, setInches] = useState(55);
  const ideal4kMin = (inches * 2.54 * 1.2) / 100;
  const ideal4kMax = (inches * 2.54 * 1.6) / 100;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 text-center">
      <div className="max-w-md mx-auto">
        <label className="block text-xs font-bold text-slate-500 mb-2">{isEn ? `TV Screen Size: ${inches} inches` : `اندازه صفحه تلویزیون: ${inches} اینچ`}</label>
        <input type="range" min={32} max={98} value={inches} onChange={(e) => setInches(Number(e.target.value))} className="w-full" />
      </div>
      <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200">
        <div className="text-xs font-bold text-blue-700">{isEn ? 'Optimal 4K Viewing Distance' : 'فاصله استاندارد مبل تا تلویزیون 4K'}</div>
        <div className="mt-2 text-3xl font-black font-mono text-blue-600" dir="ltr">{ideal4kMin.toFixed(1)}m – {ideal4kMax.toFixed(1)}m</div>
      </div>
    </div>
  );
}

/* ========================= 11. RING SIZE CALCULATOR ========================= */
export function RingSizeCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [circumferenceMm, setCircumferenceMm] = useState(54.4);
  const euSize = Math.round(circumferenceMm);
  const usSize = Math.max(3, Math.min(13, Number(((circumferenceMm - 44.2) / 2.55 + 3).toFixed(1))));
  const diameterMm = (circumferenceMm / Math.PI).toFixed(1);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-2">{isEn ? `Finger Circumference: ${circumferenceMm} mm` : `دور انگشت با نخ یا متر: ${circumferenceMm} میلی‌متر`}</label>
        <input type="range" min={44} max={72} step={0.5} value={circumferenceMm} onChange={(e) => setCircumferenceMm(Number(e.target.value))} className="w-full" />
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30"><div className="text-xs text-slate-500">{isEn ? 'Iran / EU Size' : 'سایز ایران / اروپا'}</div><div className="text-2xl font-black font-mono text-blue-600">{euSize}</div></div>
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><div className="text-xs text-slate-500">US Size</div><div className="text-2xl font-black font-mono text-emerald-600">{usSize}</div></div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800"><div className="text-xs text-slate-500">{isEn ? 'Inner Diameter' : 'قطر داخلی'}</div><div className="text-2xl font-black font-mono">{diameterMm} mm</div></div>
      </div>
    </div>
  );
}
