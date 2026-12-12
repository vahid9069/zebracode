'use client';

import React, { useState, useMemo } from 'react';
import jalaali from 'jalaali-js';
import { CalendarCheck, Plus, Trash2, Calculator } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface ChequeItem {
  id: string;
  amount: number;
  jy: number;
  jm: number;
  jd: number;
}

interface ChequeMaturityProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

function jalaliToEpochDays(jy: number, jm: number, jd: number): number {
  const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
  return Math.floor(Date.UTC(gy, gm - 1, gd) / 86400000);
}

function epochDaysToJalali(days: number): { jy: number; jm: number; jd: number; iso: string } {
  const dt = new Date(days * 86400000);
  const gy = dt.getUTCFullYear();
  const gm = dt.getUTCMonth() + 1;
  const gd = dt.getUTCDate();
  const j = jalaali.toJalaali(gy, gm, gd);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { ...j, iso: `${gy}-${pad(gm)}-${pad(gd)}` };
}

export function ChequeMaturity({ locale = 'fa' }: ChequeMaturityProps) {
  const isEn = locale === 'en';
  const today = new Date();
  const todayJ = jalaali.toJalaali(today.getFullYear(), today.getMonth() + 1, today.getDate());

  const [baseDate, setBaseDate] = useState({ jy: todayJ.jy, jm: todayJ.jm, jd: todayJ.jd });
  const [cheques, setCheques] = useState<ChequeItem[]>([
    { id: '1', amount: 50000000, jy: todayJ.jy, jm: Math.min(12, todayJ.jm + 1), jd: Math.min(29, todayJ.jd) },
    { id: '2', amount: 80000000, jy: todayJ.jy, jm: Math.min(12, todayJ.jm + 2), jd: Math.min(29, todayJ.jd) },
  ]);

  const addCheque = () => {
    setCheques((prev) => [
      ...prev,
      { id: String(Date.now()), amount: 50000000, jy: todayJ.jy, jm: Math.min(12, todayJ.jm + 1), jd: 15 },
    ]);
  };

  const removeCheque = (id: string) => {
    setCheques((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  };

  const updateCheque = (id: string, patch: Partial<ChequeItem>) => {
    setCheques((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const result = useMemo(() => {
    const baseEpoch = jalaliToEpochDays(baseDate.jy, baseDate.jm, baseDate.jd);
    let totalAmount = 0;
    let weightedDaysSum = 0;

    for (const c of cheques) {
      const amt = Number(c.amount) || 0;
      if (amt <= 0) continue;
      const diffDays = jalaliToEpochDays(c.jy, c.jm, c.jd) - baseEpoch;
      totalAmount += amt;
      weightedDaysSum += amt * diffDays;
    }

    if (totalAmount <= 0) return null;
    const avgDays = Math.round(weightedDaysSum / totalAmount);
    const maturityDate = epochDaysToJalali(baseEpoch + avgDays);
    return { totalAmount, avgDays, maturityDate };
  }, [baseDate, cheques]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (n: number) => (isEn ? n.toLocaleString('en-US') : n.toLocaleString('fa-IR'));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {isEn ? 'Base Date (Jalali) & Cheque List' : 'تاریخ مبدا و لیست چک‌ها (تقویم شمسی):'}
            </h3>
          </div>
          <button
            type="button"
            onClick={addCheque}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Add Cheque' : 'افزودن چک جدید'}</span>
          </button>
        </div>

        {/* Base Date */}
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {isEn ? 'Reference / Start Date (Jalali):' : 'تاریخ مبدا (شروع محاسبه):'}
          </span>
          <div className="flex items-center gap-2" dir="ltr">
            <input type="number" value={baseDate.jy} min={1390} max={1450} onChange={(e) => setBaseDate({ ...baseDate, jy: Number(e.target.value) })} className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-center" />
            <span>/</span>
            <input type="number" value={baseDate.jm} min={1} max={12} onChange={(e) => setBaseDate({ ...baseDate, jm: Math.max(1, Math.min(12, Number(e.target.value))) })} className="w-14 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-center" />
            <span>/</span>
            <input type="number" value={baseDate.jd} min={1} max={31} onChange={(e) => setBaseDate({ ...baseDate, jd: Math.max(1, Math.min(31, Number(e.target.value))) })} className="w-14 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-center" />
          </div>
        </div>

        {/* Cheque rows */}
        <div className="space-y-3">
          {cheques.map((c, idx) => (
            <div key={c.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30">
              <div className="md:col-span-1 text-xs font-bold text-slate-500">
                #{idx + 1}
              </div>
              <div className="md:col-span-5">
                <NumericInput value={c.amount} onChange={(val) => updateCheque(c.id, { amount: val })} unit={isEn ? 'Toman' : 'تومان'} />
              </div>
              <div className="md:col-span-5 flex items-center gap-1.5" dir="ltr">
                <input type="number" value={c.jy} min={1390} max={1450} onChange={(e) => updateCheque(c.id, { jy: Number(e.target.value) })} className="w-20 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-center" />
                <span>/</span>
                <input type="number" value={c.jm} min={1} max={12} onChange={(e) => updateCheque(c.id, { jm: Math.max(1, Math.min(12, Number(e.target.value))) })} className="w-14 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-center" />
                <span>/</span>
                <input type="number" value={c.jd} min={1} max={31} onChange={(e) => updateCheque(c.id, { jd: Math.max(1, Math.min(31, Number(e.target.value))) })} className="w-14 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-center" />
              </div>
              <div className="md:col-span-1 flex justify-end">
                <button type="button" onClick={() => removeCheque(c.id)} disabled={cheques.length <= 1} className="p-2 rounded-xl text-slate-400 hover:text-rose-600 disabled:opacity-30">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
            <span className="text-xs font-bold text-blue-700 dark:text-blue-300 block">
              {isEn ? 'Weighted Average Maturity Date' : 'تاریخ رأس چک‌ها (شمسی)'}
            </span>
            <div className="mt-2 text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 font-mono" dir="ltr">
              {result.maturityDate.jy}/{pad(result.maturityDate.jm)}/{pad(result.maturityDate.jd)}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono" dir="ltr">{result.maturityDate.iso}</p>
          </div>

          <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-center">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">
              {isEn ? 'Average Duration from Start' : 'میانگین مدت (روز از مبدا)'}
            </span>
            <div className="mt-2 text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {fmt(result.avgDays)} <span className="text-xs font-normal">{isEn ? 'Days' : 'روز'}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {isEn ? `~ ${(result.avgDays / 30).toFixed(1)} months` : `حدود ${(result.avgDays / 30).toFixed(1)} ماه`}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
              {isEn ? 'Total Cheques Amount' : 'جمع کل مبلغ چک‌ها'}
            </span>
            <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-800 dark:text-slate-100 font-mono">
              {fmt(result.totalAmount)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-center gap-1">
              <Calculator className="w-3.5 h-3.5" />
              <span>{isEn ? `${cheques.length} cheques` : `${fmt(cheques.length)} فقره چک`}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
