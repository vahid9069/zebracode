'use client';

import React, { useState } from 'react';
import { Copy, Check, ArrowLeftRight } from 'lucide-react';

interface PersianNumberConverterProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function convertDigits(text: string, target: 'fa' | 'en' | 'ar'): string {
  const normalized = text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  if (target === 'en') return normalized;
  const map = target === 'fa' ? FA_DIGITS : AR_DIGITS;
  return normalized.replace(/[0-9]/g, (d) => map[Number(d)]);
}

export function PersianNumberConverter({ locale = 'fa' }: PersianNumberConverterProps) {
  const isEn = locale === 'en';
  const [input, setInput] = useState(isEn ? 'Order #1404589 — Price: ۲,۵۰۰,۰۰۰ Toman (٠٩١٢٣٤٥٦٧٨٩)' : 'شماره سفارش 1404589 — مبلغ: ۲,۵۰۰,۰۰۰ تومان (٠٩١٢٣٤٥٦٧٨٩)');
  const [target, setTarget] = useState<'fa' | 'en' | 'ar'>('fa');
  const [copied, setCopied] = useState(false);

  const output = convertDigits(input, target);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-blue-600" />
          {[
            { id: 'fa' as const, labelFa: 'تبدیل به اعداد فارسی (۰-۹)', labelEn: 'Convert to Persian (۰-۹)' },
            { id: 'en' as const, labelFa: 'تبدیل به اعداد انگلیسی (0-9)', labelEn: 'Convert to English (0-9)' },
            { id: 'ar' as const, labelFa: 'تبدیل به اعداد عربی (٠-٩)', labelEn: 'Convert to Arabic (٠-٩)' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTarget(opt.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                target === opt.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {isEn ? opt.labelEn : opt.labelFa}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5">
              {isEn ? 'Input Text:' : 'متن ورودی:'}
            </label>
            <textarea
              rows={6}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm leading-relaxed"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-500">
                {isEn ? 'Converted Output:' : 'خروجی تبدیل‌شده:'}
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-xs font-bold"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : (isEn ? 'Copy' : 'کپی')}</span>
              </button>
            </div>
            <textarea
              rows={6}
              readOnly
              value={output}
              className="w-full p-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 text-sm leading-relaxed font-medium"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
