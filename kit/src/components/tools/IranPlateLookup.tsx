'use client';

import React, { useState, useMemo } from 'react';
import { Car, Search } from 'lucide-react';

interface IranPlateLookupProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

const PLATE_CODES: Array<{ code: string; provinceFa: string; cityFa: string; provinceEn: string; cityEn: string }> = [
  { code: '11', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '22', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '33', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '44', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '55', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '66', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '77', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '88', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '99', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '10', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '20', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '30', provinceFa: 'تهران', cityFa: 'تهران', provinceEn: 'Tehran', cityEn: 'Tehran' },
  { code: '21', provinceFa: 'تهران', cityFa: 'حومه تهران (ورامین، شهریار، رباط کریم...)', provinceEn: 'Tehran', cityEn: 'Tehran Suburbs' },
  { code: '78', provinceFa: 'تهران', cityFa: 'حومه تهران (دماوند، فیروزکوه، پاکدشت...)', provinceEn: 'Tehran', cityEn: 'Tehran Suburbs' },
  { code: '68', provinceFa: 'البرز', cityFa: 'کرج', provinceEn: 'Alborz', cityEn: 'Karaj' },
  { code: '38', provinceFa: 'البرز', cityFa: 'کرج و حومه', provinceEn: 'Alborz', cityEn: 'Karaj & Suburbs' },
  { code: '13', provinceFa: 'اصفهان', cityFa: 'اصفهان', provinceEn: 'Isfahan', cityEn: 'Isfahan' },
  { code: '23', provinceFa: 'اصفهان', cityFa: 'شهرستان‌های اصفهان (کاشان، نجف‌آباد...)', provinceEn: 'Isfahan', cityEn: 'Isfahan Counties' },
  { code: '43', provinceFa: 'اصفهان', cityFa: 'شهرستان‌های اصفهان (خمینی‌شهر، شاهین‌شهر...)', provinceEn: 'Isfahan', cityEn: 'Isfahan Counties' },
  { code: '53', provinceFa: 'اصفهان', cityFa: 'اصفهان', provinceEn: 'Isfahan', cityEn: 'Isfahan' },
  { code: '12', provinceFa: 'خراسان رضوی', cityFa: 'مشهد', provinceEn: 'Razavi Khorasan', cityEn: 'Mashhad' },
  { code: '32', provinceFa: 'خراسان رضوی', cityFa: 'شهرستان‌های خراسان رضوی (نیشابور، سبزوار...)', provinceEn: 'Razavi Khorasan', cityEn: 'Razavi Khorasan Counties' },
  { code: '42', provinceFa: 'خراسان رضوی', cityFa: 'مشهد و شهرستان‌ها', provinceEn: 'Razavi Khorasan', cityEn: 'Mashhad & Counties' },
  { code: '74', provinceFa: 'خراسان رضوی', cityFa: 'مشهد', provinceEn: 'Razavi Khorasan', cityEn: 'Mashhad' },
  { code: '63', provinceFa: 'فارس', cityFa: 'شیراز', provinceEn: 'Fars', cityEn: 'Shiraz' },
  { code: '73', provinceFa: 'فارس', cityFa: 'شهرستان‌های فارس (مرودشت، جهرم، کازرون...)', provinceEn: 'Fars', cityEn: 'Fars Counties' },
  { code: '83', provinceFa: 'فارس', cityFa: 'شیراز و شهرستان‌ها', provinceEn: 'Fars', cityEn: 'Shiraz & Counties' },
  { code: '93', provinceFa: 'فارس', cityFa: 'شیراز', provinceEn: 'Fars', cityEn: 'Shiraz' },
  { code: '15', provinceFa: 'آذربایجان شرقی', cityFa: 'تبریز', provinceEn: 'East Azerbaijan', cityEn: 'Tabriz' },
  { code: '25', provinceFa: 'آذربایجان شرقی', cityFa: 'شهرستان‌های آذربایجان شرقی (مراغه، مرند...)', provinceEn: 'East Azerbaijan', cityEn: 'East Azerbaijan Counties' },
  { code: '35', provinceFa: 'آذربایجان شرقی', cityFa: 'تبریز و شهرستان‌ها', provinceEn: 'East Azerbaijan', cityEn: 'Tabriz & Counties' },
  { code: '14', provinceFa: 'خوزستان', cityFa: 'اهواز', provinceEn: 'Khuzestan', cityEn: 'Ahvaz' },
  { code: '24', provinceFa: 'خوزستان', cityFa: 'شهرستان‌های خوزستان (آبادان، دزفول، خرمشهر...)', provinceEn: 'Khuzestan', cityEn: 'Khuzestan Counties' },
  { code: '34', provinceFa: 'خوزستان', cityFa: 'اهواز و شهرستان‌ها', provinceEn: 'Khuzestan', cityEn: 'Ahvaz & Counties' },
  { code: '46', provinceFa: 'گیلان', cityFa: 'رشت', provinceEn: 'Gilan', cityEn: 'Rasht' },
  { code: '56', provinceFa: 'گیلان', cityFa: 'شهرستان‌های گیلان (انزلی، لاهیجان...)', provinceEn: 'Gilan', cityEn: 'Gilan Counties' },
  { code: '76', provinceFa: 'گیلان', cityFa: 'رشت و شهرستان‌ها', provinceEn: 'Gilan', cityEn: 'Rasht & Counties' },
  { code: '62', provinceFa: 'مازندران', cityFa: 'ساری', provinceEn: 'Mazandaran', cityEn: 'Sari' },
  { code: '72', provinceFa: 'مازندران', cityFa: 'شهرستان‌های مازندران (بابل، آمل، قائم‌شهر...)', provinceEn: 'Mazandaran', cityEn: 'Mazandaran Counties' },
  { code: '82', provinceFa: 'مازندران', cityFa: 'غرب مازندران (چالوس، نوشهر، تنکابن...)', provinceEn: 'Mazandaran', cityEn: 'West Mazandaran' },
  { code: '92', provinceFa: 'مازندران', cityFa: 'مازندران', provinceEn: 'Mazandaran', cityEn: 'Mazandaran' },
  { code: '16', provinceFa: 'قم', cityFa: 'قم', provinceEn: 'Qom', cityEn: 'Qom' },
  { code: '17', provinceFa: 'آذربایجان غربی', cityFa: 'ارومیه', provinceEn: 'West Azerbaijan', cityEn: 'Urmia' },
  { code: '27', provinceFa: 'آذربایجان غربی', cityFa: 'شهرستان‌های آذربایجان غربی (خوی، مهاباد...)', provinceEn: 'West Azerbaijan', cityEn: 'West Azerbaijan Counties' },
  { code: '18', provinceFa: 'همدان', cityFa: 'همدان', provinceEn: 'Hamadan', cityEn: 'Hamadan' },
  { code: '28', provinceFa: 'همدان', cityFa: 'شهرستان‌های همدان (ملایر، نهاوند...)', provinceEn: 'Hamadan', cityEn: 'Hamadan Counties' },
  { code: '19', provinceFa: 'کرمانشاه', cityFa: 'کرمانشاه', provinceEn: 'Kermanshah', cityEn: 'Kermanshah' },
  { code: '29', provinceFa: 'کرمانشاه', cityFa: 'شهرستان‌های کرمانشاه', provinceEn: 'Kermanshah', cityEn: 'Kermanshah Counties' },
  { code: '45', provinceFa: 'کرمان', cityFa: 'کرمان', provinceEn: 'Kerman', cityEn: 'Kerman' },
  { code: '65', provinceFa: 'کرمان', cityFa: 'شهرستان‌های کرمان (رفسنجان، سیرجان...)', provinceEn: 'Kerman', cityEn: 'Kerman Counties' },
  { code: '75', provinceFa: 'کرمان', cityFa: 'کرمان و شهرستان‌ها', provinceEn: 'Kerman', cityEn: 'Kerman & Counties' },
  { code: '54', provinceFa: 'یزد', cityFa: 'یزد', provinceEn: 'Yazd', cityEn: 'Yazd' },
  { code: '64', provinceFa: 'یزد', cityFa: 'شهرستان‌های یزد', provinceEn: 'Yazd', cityEn: 'Yazd Counties' },
  { code: '47', provinceFa: 'مرکزی', cityFa: 'اراک', provinceEn: 'Markazi', cityEn: 'Arak' },
  { code: '57', provinceFa: 'مرکزی', cityFa: 'شهرستان‌های مرکزی (ساوه، خمین...)', provinceEn: 'Markazi', cityEn: 'Markazi Counties' },
  { code: '79', provinceFa: 'قزوین', cityFa: 'قزوین', provinceEn: 'Qazvin', cityEn: 'Qazvin' },
  { code: '89', provinceFa: 'قزوین', cityFa: 'شهرستان‌های قزوین', provinceEn: 'Qazvin', cityEn: 'Qazvin Counties' },
  { code: '87', provinceFa: 'زنجان', cityFa: 'زنجان', provinceEn: 'Zanjan', cityEn: 'Zanjan' },
  { code: '97', provinceFa: 'زنجان', cityFa: 'شهرستان‌های زنجان', provinceEn: 'Zanjan', cityEn: 'Zanjan Counties' },
  { code: '59', provinceFa: 'گلستان', cityFa: 'گرگان', provinceEn: 'Golestan', cityEn: 'Gorgan' },
  { code: '69', provinceFa: 'گلستان', cityFa: 'شهرستان‌های گلستان (گنبد، علی‌آباد...)', provinceEn: 'Golestan', cityEn: 'Golestan Counties' },
  { code: '84', provinceFa: 'هرمزگان', cityFa: 'بندرعباس', provinceEn: 'Hormozgan', cityEn: 'Bandar Abbas' },
  { code: '94', provinceFa: 'هرمزگان', cityFa: 'شهرستان‌های هرمزگان', provinceEn: 'Hormozgan', cityEn: 'Hormozgan Counties' },
  { code: '48', provinceFa: 'بوشهر', cityFa: 'بوشهر', provinceEn: 'Bushehr', cityEn: 'Bushehr' },
  { code: '58', provinceFa: 'بوشهر', cityFa: 'شهرستان‌های بوشهر', provinceEn: 'Bushehr', cityEn: 'Bushehr Counties' },
  { code: '51', provinceFa: 'کردستان', cityFa: 'سنندج', provinceEn: 'Kurdistan', cityEn: 'Sanandaj' },
  { code: '61', provinceFa: 'کردستان', cityFa: 'شهرستان‌های کردستان', provinceEn: 'Kurdistan', cityEn: 'Kurdistan Counties' },
  { code: '31', provinceFa: 'لرستان', cityFa: 'خرم‌آباد', provinceEn: 'Lorestan', cityEn: 'Khorramabad' },
  { code: '41', provinceFa: 'لرستان', cityFa: 'شهرستان‌های لرستان (بروجرد...)', provinceEn: 'Lorestan', cityEn: 'Lorestan Counties' },
  { code: '91', provinceFa: 'اردبیل', cityFa: 'اردبیل', provinceEn: 'Ardabil', cityEn: 'Ardabil' },
  { code: '86', provinceFa: 'سمنان', cityFa: 'سمنان', provinceEn: 'Semnan', cityEn: 'Semnan' },
  { code: '96', provinceFa: 'سمنان', cityFa: 'شهرستان‌های سمنان (شاهرود، دامغان...)', provinceEn: 'Semnan', cityEn: 'Semnan Counties' },
  { code: '85', provinceFa: 'سیستان و بلوچستان', cityFa: 'زاهدان', provinceEn: 'Sistan & Baluchestan', cityEn: 'Zahedan' },
  { code: '95', provinceFa: 'سیستان و بلوچستان', cityFa: 'شهرستان‌های سیستان و بلوچستان', provinceEn: 'Sistan & Baluchestan', cityEn: 'Sistan Counties' },
  { code: '71', provinceFa: 'چهارمحال و بختیاری', cityFa: 'شهرکرد', provinceEn: 'Chaharmahal', cityEn: 'Shahrekord' },
  { code: '81', provinceFa: 'چهارمحال و بختیاری', cityFa: 'شهرستان‌ها', provinceEn: 'Chaharmahal', cityEn: 'Counties' },
  { code: '98', provinceFa: 'ایلام', cityFa: 'ایلام', provinceEn: 'Ilam', cityEn: 'Ilam' },
  { code: '49', provinceFa: 'کهگیلویه و بویراحمد', cityFa: 'یاسوج', provinceEn: 'Kohgiluyeh', cityEn: 'Yasuj' },
  { code: '26', provinceFa: 'خراسان شمالی', cityFa: 'بجنورد', provinceEn: 'North Khorasan', cityEn: 'Bojnord' },
  { code: '52', provinceFa: 'خراسان جنوبی', cityFa: 'بیرجند', provinceEn: 'South Khorasan', cityEn: 'Birjand' },
];

function toEnDigits(str: string) {
  return str.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

export function IranPlateLookup({ locale = 'fa' }: IranPlateLookupProps) {
  const isEn = locale === 'en';
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = toEnDigits(query).trim().toLowerCase();
    if (!q) return PLATE_CODES;
    return PLATE_CODES.filter(
      (item) =>
        item.code.includes(q) ||
        item.provinceFa.includes(q) ||
        item.cityFa.includes(q) ||
        item.provinceEn.toLowerCase().includes(q) ||
        item.cityEn.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="relative">
          <Search className={`w-5 h-5 text-slate-400 absolute top-3.5 ${isEn ? 'left-4' : 'right-4'}`} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Enter 2-digit plate code (e.g. 68, 13, 46) or city name...' : 'کد دو رقمی پلاک (مثلاً ۶۸، ۱۳، ۴۶) یا نام شهر/استان را وارد کنید...'}
            className={`w-full py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold ${isEn ? 'pl-12 pr-4' : 'pr-12 pl-4'}`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[28rem] overflow-y-auto p-1">
          {filtered.map((item) => (
            <div key={item.code} className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
              <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex flex-col items-center justify-center shrink-0 font-mono">
                <span className="text-[9px] opacity-80">IR</span>
                <span className="text-base font-black leading-none">{item.code}</span>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isEn ? item.provinceEn : item.provinceFa}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {isEn ? item.cityEn : item.cityFa}
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-10 text-sm text-slate-400 flex flex-col items-center gap-2">
              <Car className="w-8 h-8 opacity-50" />
              <span>{isEn ? 'No matching plate code found.' : 'کد پلاک یا شهری با این مشخصات پیدا نشد.'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
