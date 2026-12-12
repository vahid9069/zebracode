'use client';

import React, { useState, useMemo } from 'react';
import { TrendingUp } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface CompoundInterestProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function CompoundInterest({ locale = 'fa' }: CompoundInterestProps) {
  const isEn = locale === 'en';
  const [principal, setPrincipal] = useState<number>(100000000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(5000000);
  const [annualRate, setAnnualRate] = useState<number>(25);
  const [years, setYears] = useState<number>(5);

  const summary = useMemo(() => {
    const r = (Number(annualRate) || 0) / 100 / 12;
    const totalMonths = Math.max(1, Math.min(50, Number(years) || 1)) * 12;
    let balance = Number(principal) || 0;
    let totalInvested = balance;
    const yearly: Array<{ year: number; invested: number; interest: number; balance: number }> = [];

    for (let m = 1; m <= totalMonths; m++) {
      balance = balance * (1 + r) + (Number(monthlyContribution) || 0);
      totalInvested += Number(monthlyContribution) || 0;
      if (m % 12 === 0) {
        yearly.push({
          year: m / 12,
          invested: Math.round(totalInvested),
          interest: Math.round(balance - totalInvested),
          balance: Math.round(balance),
        });
      }
    }

    return {
      finalBalance: Math.round(balance),
      totalInvested: Math.round(totalInvested),
      totalProfit: Math.round(balance - totalInvested),
      yearly,
    };
  }, [principal, monthlyContribution, annualRate, years]);

  const fmt = (n: number) => (isEn ? n.toLocaleString('en-US') : n.toLocaleString('fa-IR'));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {isEn ? 'Compound Growth Parameters' : 'تنظیمات سرمایه‌گذاری و سود مرکب:'}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Initial Investment:' : 'سرمایه اولیه:'}
            </label>
            <NumericInput value={principal} onChange={setPrincipal} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Monthly Addition:' : 'واریز ماهانه اضافی:'}
            </label>
            <NumericInput value={monthlyContribution} onChange={setMonthlyContribution} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Annual Return Rate (%):' : 'نرخ سود سالانه (٪):'}
            </label>
            <input
              type="number"
              min={0}
              max={200}
              step={0.5}
              value={annualRate}
              onChange={(e) => setAnnualRate(Math.max(0, Number(e.target.value)))}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Investment Period (Years):' : 'مدت سرمایه‌گذاری (سال):'}
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={years}
              onChange={(e) => setYears(Math.max(1, Math.min(50, Number(e.target.value))))}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-300 block">{isEn ? 'Final Balance' : 'سرمایه نهایی (با سود مرکب)'}</span>
          <div className="mt-2 text-2xl font-black font-mono text-blue-600 dark:text-blue-400">{fmt(summary.finalBalance)}</div>
        </div>
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <span className="text-xs font-bold text-slate-500 block">{isEn ? 'Total Invested' : 'کل آورده نقدی شما'}</span>
          <div className="mt-2 text-2xl font-black font-mono text-slate-800 dark:text-slate-100">{fmt(summary.totalInvested)}</div>
        </div>
        <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-center">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">{isEn ? 'Total Compound Profit' : 'کل سود مرکب خالص'}</span>
          <div className="mt-2 text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">{fmt(summary.totalProfit)}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-3">{isEn ? 'Year' : 'سال'}</th>
              <th className="py-2.5 px-3">{isEn ? 'Total Invested' : 'مجموع آورده'}</th>
              <th className="py-2.5 px-3">{isEn ? 'Total Profit' : 'سود مرکب انباشته'}</th>
              <th className="py-2.5 px-3">{isEn ? 'End Balance' : 'موجودی پایان سال'}</th>
            </tr>
          </thead>
          <tbody>
            {summary.yearly.map((row) => (
              <tr key={row.year} className="border-b border-slate-100 dark:border-slate-800/60 font-mono">
                <td className="py-2.5 px-3 font-bold">{fmt(row.year)}</td>
                <td className="py-2.5 px-3">{fmt(row.invested)}</td>
                <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400 font-bold">+{fmt(row.interest)}</td>
                <td className="py-2.5 px-3 font-bold text-blue-600 dark:text-blue-400">{fmt(row.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
