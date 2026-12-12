'use client';

import React, { useState } from 'react';
import { Home, ArrowLeftRight, Calculator } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface RentMortgageConverterProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function RentMortgageConverter({ locale = 'fa' }: RentMortgageConverterProps) {
  const isEn = locale === 'en';
  const [currentDeposit, setCurrentDeposit] = useState<number>(300000000); // 300M Toman
  const [currentRent, setCurrentRent] = useState<number>(12000000); // 12M Toman
  const [ratePercent, setRatePercent] = useState<number>(3); // 3% monthly (30M deposit = 900k-1M rent)
  const [targetDeposit, setTargetDeposit] = useState<number>(500000000); // 500M Toman

  const rate = Math.max(0.1, Number(ratePercent) || 3) / 100;
  const fullMortgageEquivalent = Math.round(currentDeposit + currentRent / rate);
  const fullRentEquivalent = Math.round(currentRent + currentDeposit * rate);
  const newMonthlyRent = Math.max(0, Math.round((fullMortgageEquivalent - targetDeposit) * rate));

  const fmt = (n: number) => (isEn ? n.toLocaleString('en-US') : n.toLocaleString('fa-IR'));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Home className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {isEn ? 'Current Lease & Conversion Rate' : 'مشخصات رهن و اجاره فعلی:'}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Current Deposit (Toman):' : 'مبلغ رهن (ودیعه) فعلی:'}
            </label>
            <NumericInput value={currentDeposit} onChange={setCurrentDeposit} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Current Monthly Rent:' : 'اجاره ماهانه فعلی:'}
            </label>
            <NumericInput value={currentRent} onChange={setCurrentRent} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Conversion Rate (% per month):' : 'نرخ تبدیل ماهانه (درصد):'}
            </label>
            <input
              type="number"
              step={0.1}
              min={0.5}
              max={10}
              value={ratePercent}
              onChange={(e) => setRatePercent(Math.max(0.1, Number(e.target.value)))}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              {isEn ? 'Iran market standard: 3% (3M rent per 100M)' : 'عرف بازار: ۳٪ (هر ۱۰۰ میلیون = ۳ میلیون اجاره)'}
            </span>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Desired New Deposit:' : 'مبلغ رهن دلخواه جدید:'}
            </label>
            <NumericInput value={targetDeposit} onChange={setTargetDeposit} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-300 block">
            {isEn ? 'New Monthly Rent for Desired Deposit' : 'اجاره ماهانه جدید (با رهن دلخواه)'}
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 font-mono">
            {fmt(newMonthlyRent)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {isEn ? `With ${fmt(targetDeposit)} deposit` : `در ازای ${fmt(targetDeposit)} تومان رهن`}
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-center">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">
            {isEn ? 'Full Mortgage (Zero Rent)' : 'معادل رهن کامل (اجاره صفر)'}
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {fmt(fullMortgageEquivalent)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-center gap-1">
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{isEn ? 'Total deposit with no monthly rent' : 'کل ودیعه بدون پرداخت اجاره ماهانه'}</span>
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-center">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-300 block">
            {isEn ? 'Full Rent (Zero Deposit)' : 'معادل اجاره کامل (بدون رهن)'}
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono">
            {fmt(fullRentEquivalent)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-center gap-1">
            <Calculator className="w-3.5 h-3.5" />
            <span>{isEn ? 'Monthly rent if deposit is 0' : 'اجاره ماهانه در حالت صفر بودن ودیعه'}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
