'use client';

import React, { useState, useMemo } from 'react';
import { Moon, Sun, Clock } from 'lucide-react';

interface SleepCalculatorProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

function formatMinutes(totalMin: number): string {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function SleepCalculator({ locale = 'fa' }: SleepCalculatorProps) {
  const isEn = locale === 'en';
  const [mode, setMode] = useState<'wake' | 'sleep'>('wake');
  const [timeStr, setTimeStr] = useState<string>('07:00');
  const [fallAsleepMin, setFallAsleepMin] = useState<number>(15);

  const suggestions = useMemo(() => {
    const [hStr, mStr] = timeStr.split(':');
    const baseMin = (parseInt(hStr, 10) || 0) * 60 + (parseInt(mStr, 10) || 0);
    const cycles = [6, 5, 4, 3]; // 9h, 7.5h, 6h, 4.5h

    return cycles.map((c) => {
      const durationMin = c * 90;
      const targetMin = mode === 'wake' ? baseMin - durationMin - fallAsleepMin : baseMin + durationMin + fallAsleepMin;
      return {
        cycles: c,
        hours: (durationMin / 60).toFixed(1),
        time: formatMinutes(targetMin),
        recommended: c === 5 || c === 6,
      };
    });
  }, [mode, timeStr, fallAsleepMin]);

  const setNow = () => {
    const now = new Date();
    setMode('sleep');
    setTimeStr(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('wake')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
              mode === 'wake' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>{isEn ? 'I want to wake up at...' : 'می‌خواهم ساعت مشخصی بیدار شوم'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('sleep')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border ${
              mode === 'sleep' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>{isEn ? 'I am going to sleep at...' : 'می‌خواهم ساعت مشخصی بخوابم'}</span>
          </button>
          <button
            type="button"
            onClick={setNow}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900"
          >
            <Clock className="w-4 h-4" />
            <span>{isEn ? 'Sleep Right Now' : 'الان می‌خوابم!'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {mode === 'wake'
                ? (isEn ? 'Target Wake-Up Time:' : 'ساعت بیدار شدن:')
                : (isEn ? 'Bedtime:' : 'ساعت رفتن به رختخواب:')}
            </label>
            <input
              type="time"
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-lg font-mono font-bold text-center"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? `Time to Fall Asleep (${fallAsleepMin} min):` : `زمان به خواب رفتن (${fallAsleepMin} دقیقه):`}
            </label>
            <input
              type="range"
              min={5}
              max={45}
              step={5}
              value={fallAsleepMin}
              onChange={(e) => setFallAsleepMin(Number(e.target.value))}
              className="w-full mt-3"
            />
            <span className="text-[11px] text-slate-400 block mt-1">
              {isEn ? 'Average person takes ~15 minutes to fall asleep' : 'به‌طور میانگین ۱۵ دقیقه طول می‌کشد تا خوابتان ببرد'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {suggestions.map((s) => (
          <div
            key={s.cycles}
            className={`p-6 rounded-3xl border text-center space-y-2 ${
              s.recommended
                ? 'bg-indigo-50/80 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800 shadow-sm'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}
          >
            {s.recommended && (
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                {isEn ? 'Recommended' : 'پیشنهادی'}
              </span>
            )}
            <div className="text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400" dir="ltr">
              {s.time}
            </div>
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {isEn ? `${s.cycles} Sleep Cycles (${s.hours}h)` : `${s.cycles} چرخه خواب (${s.hours} ساعت)`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
