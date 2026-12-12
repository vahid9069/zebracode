'use client';

import React, { useState, useMemo } from 'react';
import { Landmark, CheckCircle2, XCircle, CreditCard } from 'lucide-react';

interface IranBankCardProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

const CARD_BINS: Record<string, { fa: string; en: string }> = {
  '603799': { fa: 'بانک ملی ایران', en: 'Bank Melli Iran' },
  '589210': { fa: 'بانک سپه', en: 'Bank Sepah' },
  '627648': { fa: 'بانک توسعه صادرات', en: 'Export Development Bank' },
  '627961': { fa: 'بانک صنعت و معدن', en: 'Bank of Industry & Mine' },
  '603770': { fa: 'بانک کشاورزی', en: 'Bank Keshavarzi' },
  '628023': { fa: 'بانک مسکن', en: 'Bank Maskan' },
  '627760': { fa: 'پست بانک ایران', en: 'Post Bank of Iran' },
  '502908': { fa: 'بانک توسعه تعاون', en: 'Tosee Taavon Bank' },
  '627412': { fa: 'بانک اقتصاد نوین', en: 'EN Bank' },
  '622106': { fa: 'بانک پارسیان', en: 'Parsian Bank' },
  '502229': { fa: 'بانک پاسارگاد', en: 'Bank Pasargad' },
  '627488': { fa: 'بانک کارآفرین', en: 'Karafarin Bank' },
  '621986': { fa: 'بانک سامان', en: 'Saman Bank' },
  '639346': { fa: 'بانک سینا', en: 'Sina Bank' },
  '639607': { fa: 'بانک سرمایه', en: 'Sarmayeh Bank' },
  '502806': { fa: 'بانک شهر', en: 'Shahr Bank' },
  '504706': { fa: 'بانک شهر', en: 'Shahr Bank' },
  '502938': { fa: 'بانک دی', en: 'Bank Day' },
  '603769': { fa: 'بانک صادرات ایران', en: 'Bank Saderat Iran' },
  '610433': { fa: 'بانک ملت', en: 'Bank Mellat' },
  '627353': { fa: 'بانک تجارت', en: 'Bank Tejarat' },
  '585983': { fa: 'بانک تجارت', en: 'Bank Tejarat' },
  '589463': { fa: 'بانک رفاه کارگران', en: 'Refah Bank' },
  '627381': { fa: 'بانک انصار (سپه)', en: 'Ansar (Sepah) Bank' },
  '636214': { fa: 'بانک آینده', en: 'Ayandeh Bank' },
  '505785': { fa: 'بانک ایران زمین', en: 'Iran Zamin Bank' },
  '606373': { fa: 'بانک قرض‌الحسنه مهر ایران', en: 'Mehr Iran Bank' },
  '504172': { fa: 'بانک قرض‌الحسنه رسالت', en: 'Resalat Bank' },
  '505416': { fa: 'بانک گردشگری', en: 'Tourism Bank' },
  '636949': { fa: 'بانک حکمت ایرانیان (سپه)', en: 'Hekmat (Sepah) Bank' },
  '505801': { fa: 'موسسه ملل', en: 'Melal Credit' },
  '585947': { fa: 'بانک خاورمیانه', en: 'Middle East Bank' },
};

const IBAN_BANK_CODES: Record<string, { fa: string; en: string }> = {
  '010': { fa: 'بانک مرکزی', en: 'Central Bank of Iran' },
  '011': { fa: 'بانک صنعت و معدن', en: 'Bank of Industry & Mine' },
  '012': { fa: 'بانک ملت', en: 'Bank Mellat' },
  '013': { fa: 'بانک رفاه کارگران', en: 'Refah Bank' },
  '014': { fa: 'بانک مسکن', en: 'Bank Maskan' },
  '015': { fa: 'بانک سپه', en: 'Bank Sepah' },
  '016': { fa: 'بانک کشاورزی', en: 'Bank Keshavarzi' },
  '017': { fa: 'بانک ملی ایران', en: 'Bank Melli Iran' },
  '018': { fa: 'بانک تجارت', en: 'Bank Tejarat' },
  '019': { fa: 'بانک صادرات ایران', en: 'Bank Saderat Iran' },
  '020': { fa: 'بانک توسعه صادرات', en: 'Export Development Bank' },
  '021': { fa: 'پست بانک ایران', en: 'Post Bank of Iran' },
  '022': { fa: 'بانک توسعه تعاون', en: 'Tosee Taavon Bank' },
  '051': { fa: 'موسسه اعتباری توسعه', en: 'Tosee Credit' },
  '054': { fa: 'بانک پارسیان', en: 'Parsian Bank' },
  '055': { fa: 'بانک اقتصاد نوین', en: 'EN Bank' },
  '056': { fa: 'بانک سامان', en: 'Saman Bank' },
  '057': { fa: 'بانک پاسارگاد', en: 'Bank Pasargad' },
  '058': { fa: 'بانک سرمایه', en: 'Sarmayeh Bank' },
  '059': { fa: 'بانک سینا', en: 'Sina Bank' },
  '060': { fa: 'بانک قرض‌الحسنه مهر ایران', en: 'Mehr Iran Bank' },
  '061': { fa: 'بانک شهر', en: 'Shahr Bank' },
  '062': { fa: 'بانک آینده', en: 'Ayandeh Bank' },
  '064': { fa: 'بانک گردشگری', en: 'Tourism Bank' },
  '066': { fa: 'بانک دی', en: 'Bank Day' },
  '069': { fa: 'بانک ایران زمین', en: 'Iran Zamin Bank' },
  '070': { fa: 'بانک قرض‌الحسنه رسالت', en: 'Resalat Bank' },
  '078': { fa: 'بانک خاورمیانه', en: 'Middle East Bank' },
};

function toEnglishDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

function validateLuhn(digits: string): boolean {
  if (!/^\d{16}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let n = parseInt(digits[i], 10);
    if (i % 2 === 0) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

function validateIranIban(raw: string): { valid: boolean; clean: string; bankCode: string } {
  const clean = toEnglishDigits(raw).replace(/[\s-]/g, '').toUpperCase();
  const normalized = clean.startsWith('IR') ? clean : `IR${clean}`;
  if (!/^IR\d{24}$/.test(normalized)) {
    return { valid: false, clean: normalized, bankCode: normalized.slice(4, 7) };
  }
  const rearranged = normalized.slice(4) + '1827' + normalized.slice(2, 4);
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    remainder = (remainder * 10 + parseInt(rearranged[i], 10)) % 97;
  }
  return { valid: remainder === 1, clean: normalized, bankCode: normalized.slice(4, 7) };
}

export function IranBankCard({ locale = 'fa' }: IranBankCardProps) {
  const isEn = locale === 'en';
  const [tab, setTab] = useState<'card' | 'iban'>('card');
  const [cardInput, setCardInput] = useState('');
  const [ibanInput, setIbanInput] = useState('');

  const cardResult = useMemo(() => {
    const digits = toEnglishDigits(cardInput).replace(/\D/g, '');
    if (!digits) return null;
    const bin = digits.slice(0, 6);
    const bank = CARD_BINS[bin];
    const isComplete = digits.length === 16;
    const isValid = isComplete && validateLuhn(digits);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1-');
    return { digits, bin, bank, isComplete, isValid, formatted };
  }, [cardInput]);

  const ibanResult = useMemo(() => {
    const trimmed = ibanInput.trim();
    if (!trimmed) return null;
    const res = validateIranIban(trimmed);
    const bank = IBAN_BANK_CODES[res.bankCode];
    return { ...res, bank };
  }, [ibanInput]);

  return (
    <div className="space-y-6">
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('card')}
          className={`px-5 py-3 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 ${
            tab === 'card' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>{isEn ? 'Bank Card Validator & Bank Lookup' : 'اعتبارسنجی شماره کارت و تشخیص بانک'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('iban')}
          className={`px-5 py-3 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 ${
            tab === 'iban' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500'
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>{isEn ? 'Iran IBAN (Sheba) Validator' : 'اعتبارسنجی شماره شبا (IBAN)'}</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        {tab === 'card' ? (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
                {isEn ? 'Enter 16-digit Iranian Bank Card Number:' : 'شماره کارت ۱۶ رقمی بانکی را وارد کنید:'}
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={22}
                value={cardInput}
                onChange={(e) => setCardInput(e.target.value)}
                placeholder="6037-9911-0000-0000"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-lg font-mono font-bold tracking-wider text-center"
              />
            </div>

            {cardResult && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-5 rounded-2xl border flex items-center gap-3 ${
                  cardResult.isValid
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                }`}>
                  {cardResult.isValid ? <CheckCircle2 className="w-6 h-6 shrink-0" /> : <XCircle className="w-6 h-6 shrink-0" />}
                  <div>
                    <div className="text-sm font-bold">
                      {cardResult.isValid
                        ? (isEn ? 'Valid Card Number (Luhn Check Passed)' : 'شماره کارت معتبر است')
                        : cardResult.isComplete
                        ? (isEn ? 'Invalid Card Number (Checksum Error)' : 'شماره کارت نامعتبر است (خطای رقم کنترلی)')
                        : (isEn ? `${cardResult.digits.length} / 16 digits entered` : `${cardResult.digits.length} از ۱۶ رقم وارد شده`)}
                    </div>
                    <div className="text-xs font-mono opacity-80 mt-0.5" dir="ltr">{cardResult.formatted}</div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center gap-3">
                  <Landmark className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">{isEn ? 'Issuing Bank:' : 'نام بانک صادرکننده:'}</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {cardResult.bank
                        ? (isEn ? cardResult.bank.en : cardResult.bank.fa)
                        : (isEn ? 'Unknown BIN prefix' : 'بانک شناسایی نشد (پیش‌شماره ناشناخته)')}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
                {isEn ? 'Enter 24-digit Iranian IBAN (with or without IR):' : 'شماره شبا ۲۴ رقمی (با یا بدون IR) را وارد کنید:'}
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={32}
                value={ibanInput}
                onChange={(e) => setIbanInput(e.target.value)}
                placeholder="IR06 0170 0000 0010 0324 2000 01"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-lg font-mono font-bold tracking-wider text-center"
              />
            </div>

            {ibanResult && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-5 rounded-2xl border flex items-center gap-3 ${
                  ibanResult.valid
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                }`}>
                  {ibanResult.valid ? <CheckCircle2 className="w-6 h-6 shrink-0" /> : <XCircle className="w-6 h-6 shrink-0" />}
                  <div>
                    <div className="text-sm font-bold">
                      {ibanResult.valid
                        ? (isEn ? 'Valid IBAN (ISO 7064 Mod-97 Passed)' : 'شماره شبا معتبر است')
                        : (isEn ? 'Invalid IBAN Number' : 'شماره شبا نامعتبر است')}
                    </div>
                    <div className="text-xs font-mono opacity-80 mt-0.5 break-all" dir="ltr">{ibanResult.clean}</div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center gap-3">
                  <Landmark className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">{isEn ? 'Bank Name:' : 'نام بانک:'}</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {ibanResult.bank
                        ? (isEn ? ibanResult.bank.en : ibanResult.bank.fa)
                        : (isEn ? `Bank Code: ${ibanResult.bankCode || '—'}` : `کد بانک: ${ibanResult.bankCode || '—'}`)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
