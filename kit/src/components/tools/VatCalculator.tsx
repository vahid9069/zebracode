'use client';

import React, { useState } from 'react';
import { Percent, Calculator } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface VatCalculatorProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function VatCalculator({ locale = 'fa' }: VatCalculatorProps) {
  const isEn = locale === 'en';
  const [mode, setMode] = useState<'add' | 'extract'>('add');
  const [amount, setAmount] = useState<number>(10000000);
  const [vatRate, setVatRate] = useState<number>(10);

  const rate = Math.max(0, Number(vatRate) || 0) / 100;
  const netAmount = mode === 'add' ? amount : Math.round(amount / (1 + rate));
  const grossAmount = mode === 'add' ? Math.round(amount * (1 + rate)) : amount;
  const vatAmount = grossAmount - netAmount;

  const fmt = (n: number) => (isEn ? n.toLocaleString('en-US') : n.toLocaleString('fa-IR'));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('add')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
              mode === 'add' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {isEn ? 'Add VAT to Net Price' : 'افزودن ارزش افزوده به مبلغ خالص'}
          </button>
          <button
            type="button"
            onClick={() => setMode('extract')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
              mode === 'extract' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {isEn ? 'Extract VAT from Gross Total' : 'استخراج ارزش افزوده از مبلغ کل فاکتور'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {mode === 'add'
                ? (isEn ? 'Net Amount (Before VAT):' : 'مبلغ خالص (قبل از مالیات):')
                : (isEn ? 'Gross Amount (Including VAT):' : 'مبلغ کل فاکتور (شامل مالیات):')}
            </label>
            <NumericInput value={amount} onChange={setAmount} unit={isEn ? 'Toman' : 'تومان'} />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'VAT Rate (%):' : 'نرخ مالیات بر ارزش افزوده (٪):'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step={0.5}
                min={0}
                max={100}
                value={vatRate}
                onChange={(e) => setVatRate(Math.max(0, Number(e.target.value)))}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
              />
              {[9, 10, 15, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setVatRate(preset)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-mono font-bold border ${
                    vatRate === preset ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <span className="text-xs font-bold text-slate-500 block">{isEn ? 'Net Amount' : 'مبلغ خالص (بدون مالیات)'}</span>
          <div className="mt-2 text-2xl font-black font-mono text-slate-800 dark:text-slate-100">
            {fmt(netAmount)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-center">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center justify-center gap-1">
            <Percent className="w-3.5 h-3.5" />
            {isEn ? `VAT Amount (${vatRate}%)` : `مبلغ ارزش افزوده (${vatRate}٪)`}
          </span>
          <div className="mt-2 text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
            {fmt(vatAmount)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center justify-center gap-1">
            <Calculator className="w-3.5 h-3.5" />
            {isEn ? 'Gross Total (With VAT)' : 'مبلغ کل نهایی (با مالیات)'}
          </span>
          <div className="mt-2 text-2xl font-black font-mono text-blue-600 dark:text-blue-400">
            {fmt(grossAmount)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
