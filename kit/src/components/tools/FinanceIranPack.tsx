'use client';

import React, { useState, useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface ToolProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

const fmtNum = (n: number, isEn: boolean) => (isEn ? Math.round(n).toLocaleString('en-US') : Math.round(n).toLocaleString('fa-IR'));

/* ========================= 1. PROFIT/LOSS & DCA ========================= */
export function ProfitLossCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [entries, setEntries] = useState([
    { id: '1', qty: 10, price: 4500000 },
    { id: '2', qty: 5, price: 5200000 },
  ]);
  const [currentPrice, setCurrentPrice] = useState(6100000);

  const stats = useMemo(() => {
    const totalQty = entries.reduce((s, e) => s + (Number(e.qty) || 0), 0);
    const totalCost = entries.reduce((s, e) => s + (Number(e.qty) || 0) * (Number(e.price) || 0), 0);
    const avgPrice = totalQty > 0 ? totalCost / totalQty : 0;
    const currentVal = totalQty * currentPrice;
    const pnl = currentVal - totalCost;
    const pnlPct = totalCost > 0 ? (pnl / totalCost) * 100 : 0;
    return { totalQty, totalCost, avgPrice, currentVal, pnl, pnlPct };
  }, [entries, currentPrice]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">{isEn ? 'Buy Entries (DCA)' : 'پله‌های خرید (طلا، ارز، سهام یا رمزارز):'}</h3>
          <button type="button" onClick={() => setEntries([...entries, { id: String(Date.now()), qty: 1, price: currentPrice }])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Plus className="w-3.5 h-3.5" />{isEn ? 'Add Buy' : 'افزودن پله'}
          </button>
        </div>
        {entries.map((e, i) => (
          <div key={e.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div className="sm:col-span-4">
              <label className="text-[10px] text-slate-400 block">{isEn ? `Quantity #${i + 1}` : `تعداد / وزن #${i + 1}`}</label>
              <input type="number" step="any" min={0} value={e.qty} onChange={(ev) => setEntries(entries.map((x) => x.id === e.id ? { ...x, qty: Number(ev.target.value) } : x))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold" />
            </div>
            <div className="sm:col-span-7">
              <label className="text-[10px] text-slate-400 block">{isEn ? 'Unit Buy Price' : 'قیمت خرید هر واحد'}</label>
              <NumericInput value={e.price} onChange={(v) => setEntries(entries.map((x) => x.id === e.id ? { ...x, price: v } : x))} unit={isEn ? 'Toman' : 'تومان'} />
            </div>
            <div className="sm:col-span-1 flex justify-end">
              <button type="button" onClick={() => entries.length > 1 && setEntries(entries.filter((x) => x.id !== e.id))} className="p-2 text-rose-500 disabled:opacity-30" disabled={entries.length <= 1}><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
        <div className="max-w-sm pt-2">
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Current / Sell Price per Unit:' : 'قیمت فعلی یا قیمت فروش هر واحد:'}</label>
          <NumericInput value={currentPrice} onChange={setCurrentPrice} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-center">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{isEn ? 'Average Buy Price' : 'میانگین قیمت خرید'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-blue-600 dark:text-blue-400">{fmtNum(stats.avgPrice, isEn)}</div>
        </div>
        <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <div className="text-xs font-bold text-slate-500">{isEn ? 'Total Cost → Current Value' : 'جمع هزینه → ارزش فعلی'}</div>
          <div className="mt-2 text-lg font-black font-mono">{fmtNum(stats.totalCost, isEn)} → {fmtNum(stats.currentVal, isEn)}</div>
        </div>
        <div className={`p-5 rounded-3xl border text-center ${stats.pnl >= 0 ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 text-rose-700 dark:text-rose-300'}`}>
          <div className="text-xs font-bold">{isEn ? 'Net Profit / Loss' : 'سود / زیان خالص'}</div>
          <div className="mt-2 text-2xl font-black font-mono">{stats.pnl >= 0 ? '+' : ''}{fmtNum(stats.pnl, isEn)} ({stats.pnlPct.toFixed(1)}%)</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 2. REAL ESTATE COMMISSION ========================= */
export function RealEstateCommission({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [dealType, setDealType] = useState<'buy' | 'rent'>('buy');
  const [price, setPrice] = useState(5000000000);
  const [deposit, setDeposit] = useState(400000000);
  const [rent, setRent] = useState(15000000);
  const [vatPct, setVatPct] = useState(10);

  // Official Tehran union formula: Buy = 0.25% each side (total 0.5%), Rent = 25% of 1 month total rent (deposit*3% + rent) each side
  const eachSideBase = dealType === 'buy' ? price * 0.0025 : (deposit * 0.03 + rent) * 0.25;
  const eachSideVat = eachSideBase * (vatPct / 100);
  const eachSideTotal = eachSideBase + eachSideVat;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex gap-2">
          <button type="button" onClick={() => setDealType('buy')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${dealType === 'buy' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Buy / Sell Property' : 'خرید و فروش ملک'}</button>
          <button type="button" onClick={() => setDealType('rent')} className={`px-4 py-2 rounded-xl text-xs font-bold border ${dealType === 'rent' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{isEn ? 'Rent / Mortgage' : 'رهن و اجاره'}</button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {dealType === 'buy' ? (
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Total Property Price (Toman):' : 'مبلغ کل معامله ملک (تومان):'}</label>
              <NumericInput value={price} onChange={setPrice} unit={isEn ? 'Toman' : 'تومان'} />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Deposit (Toman):' : 'مبلغ رهن (تومان):'}</label>
                <NumericInput value={deposit} onChange={setDeposit} unit={isEn ? 'Toman' : 'تومان'} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Monthly Rent (Toman):' : 'اجاره ماهانه (تومان):'}</label>
                <NumericInput value={rent} onChange={setRent} unit={isEn ? 'Toman' : 'تومان'} />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'VAT (%):' : 'مالیات ارزش افزوده (٪):'}</label>
            <input type="number" min={0} max={25} value={vatPct} onChange={(e) => setVatPct(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-center">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{isEn ? 'Each Side Commission (With VAT)' : 'سهم هر طرف (با ارزش افزوده)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-blue-600 dark:text-blue-400">{fmtNum(eachSideTotal, isEn)} <span className="text-xs">{isEn ? 'Toman' : 'تومان'}</span></div>
        </div>
        <div className="p-6 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-center">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-300">{isEn ? 'VAT per Side' : 'ارزش افزوده هر طرف'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-amber-600 dark:text-amber-400">{fmtNum(eachSideVat, isEn)} <span className="text-xs">{isEn ? 'Toman' : 'تومان'}</span></div>
        </div>
        <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-center">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{isEn ? 'Total Both Sides' : 'جمع کل کمیسیون دو طرف'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">{fmtNum(eachSideTotal * 2, isEn)} <span className="text-xs">{isEn ? 'Toman' : 'تومان'}</span></div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 3. INFLATION CALCULATOR ========================= */
export function InflationCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [amount, setAmount] = useState(100000000);
  const [annualInflation, setAnnualInflation] = useState(35);
  const [years, setYears] = useState(5);

  const factor = Math.pow(1 + annualInflation / 100, years);
  const futureEquivalent = amount * factor;
  const realPurchasingPower = amount / factor;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Current Amount:' : 'مبلغ فعلی (تومان):'}</label>
          <NumericInput value={amount} onChange={setAmount} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Annual Inflation Rate (%):' : 'میانگین نرخ تورم سالانه (٪):'}</label>
          <input type="number" min={0} max={200} value={annualInflation} onChange={(e) => setAnnualInflation(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Number of Years:' : 'تعداد سال:'}</label>
          <input type="number" min={1} max={50} value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-6 rounded-3xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-center">
          <div className="text-xs font-bold text-rose-700 dark:text-rose-300">{isEn ? `Purchasing Power After ${years} Years` : `قدرت خرید واقعی پس از ${years} سال`}</div>
          <div className="mt-2 text-2xl sm:text-3xl font-black font-mono text-rose-600 dark:text-rose-400">{fmtNum(realPurchasingPower, isEn)}</div>
        </div>
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-center">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{isEn ? `Amount Needed in ${years} Years for Same Value` : `مبلغ مورد نیاز پس از ${years} سال برای حفظ ارزش`}</div>
          <div className="mt-2 text-2xl sm:text-3xl font-black font-mono text-blue-600 dark:text-blue-400">{fmtNum(futureEquivalent, isEn)}</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 4. HOME RENOVATION CALC ========================= */
export function HomeRenovationCalc({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [length, setLength] = useState(5);
  const [width, setWidth] = useState(4);
  const [height, setHeight] = useState(2.8);
  const [wastePct, setWastePct] = useState(10);

  const floorArea = length * width;
  const wallArea = 2 * (length + width) * height;
  const floorWithWaste = floorArea * (1 + wastePct / 100);
  const paintLiters = ((wallArea + floorArea) * 2) / 10; // 2 coats, ~10m² per liter
  const wallpaperRolls = Math.ceil((wallArea * (1 + wastePct / 100)) / 5); // ~5m² per roll

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: isEn ? 'Room Length (m)' : 'طول اتاق (متر)', val: length, set: setLength },
          { label: isEn ? 'Room Width (m)' : 'عرض اتاق (متر)', val: width, set: setWidth },
          { label: isEn ? 'Wall Height (m)' : 'ارتفاع دیوار (متر)', val: height, set: setHeight },
          { label: isEn ? 'Waste Margin (%)' : 'درصد پرت مصالح (٪)', val: wastePct, set: setWastePct },
        ].map((f) => (
          <div key={f.label}>
            <label className="block text-xs font-bold text-slate-500 mb-1">{f.label}</label>
            <input type="number" step="0.1" min={0} value={f.val} onChange={(e) => f.set(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{isEn ? 'Floor Tile / Parquet Area' : 'متراژ سرامیک / پارکت کف (با پرت)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-blue-600">{floorWithWaste.toFixed(1)} m²</div>
        </div>
        <div className="p-5 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 text-center">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{isEn ? 'Paint Needed (2 Coats)' : 'رنگ مورد نیاز دیوار و سقف (۲ دست)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-emerald-600">{paintLiters.toFixed(1)} {isEn ? 'Liters' : 'لیتر'}</div>
        </div>
        <div className="p-5 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 text-center">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-300">{isEn ? 'Wallpaper Rolls (~5m²/roll)' : 'تعداد رول کاغذ دیواری (۵ متری)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-amber-600">{wallpaperRolls} {isEn ? 'Rolls' : 'رول'}</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 5. PROFIT MARGIN CALCULATOR ========================= */
export function ProfitMarginCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [cost, setCost] = useState(500000);
  const [sellPrice, setSellPrice] = useState(750000);

  const profit = sellPrice - cost;
  const margin = sellPrice > 0 ? (profit / sellPrice) * 100 : 0;
  const markup = cost > 0 ? (profit / cost) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Product Cost:' : 'قیمت تمام‌شده کالا:'}</label>
          <NumericInput value={cost} onChange={setCost} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Selling Price:' : 'قیمت فروش:'}</label>
          <NumericInput value={sellPrice} onChange={setSellPrice} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 text-center">
          <div className="text-xs font-bold text-emerald-700">{isEn ? 'Net Profit' : 'سود خالص هر فروش'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-emerald-600">{fmtNum(profit, isEn)}</div>
        </div>
        <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
          <div className="text-xs font-bold text-blue-700">{isEn ? 'Gross Margin (%)' : 'حاشیه سود (Margin)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-blue-600">{margin.toFixed(1)}%</div>
        </div>
        <div className="p-5 rounded-3xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 text-center">
          <div className="text-xs font-bold text-indigo-700">{isEn ? 'Markup (%)' : 'درصد سود روی خرید (Markup)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-indigo-600">{markup.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 6. SIZE CONVERTER ========================= */
const SHOE_TABLE = [
  { cm: 23.0, eu: 36, usM: 4.5, usW: 6, uk: 3.5 },
  { cm: 23.5, eu: 37, usM: 5, usW: 6.5, uk: 4 },
  { cm: 24.0, eu: 38, usM: 6, usW: 7.5, uk: 5 },
  { cm: 24.5, eu: 39, usM: 6.5, usW: 8, uk: 5.5 },
  { cm: 25.5, eu: 40, usM: 7.5, usW: 9, uk: 6.5 },
  { cm: 26.0, eu: 41, usM: 8, usW: 9.5, uk: 7 },
  { cm: 26.5, eu: 42, usM: 9, usW: 10.5, uk: 8 },
  { cm: 27.5, eu: 43, usM: 10, usW: 11.5, uk: 9 },
  { cm: 28.0, eu: 44, usM: 10.5, usW: 12, uk: 9.5 },
  { cm: 29.0, eu: 45, usM: 11.5, usW: 13, uk: 10.5 },
  { cm: 29.5, eu: 46, usM: 12, usW: 13.5, uk: 11 },
];

export function SizeConverter({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [footCm, setFootCm] = useState(26.5);
  const match = SHOE_TABLE.reduce((prev, curr) => (Math.abs(curr.cm - footCm) < Math.abs(prev.cm - footCm) ? curr : prev));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <label className="block text-xs font-bold text-slate-500">{isEn ? `Foot Length (${footCm} cm):` : `طول کف پا (${footCm} سانتی‌متر):`}</label>
        <input type="range" min={22.5} max={30} step={0.5} value={footCm} onChange={(e) => setFootCm(Number(e.target.value))} className="w-full" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 text-center"><div className="text-[11px] text-slate-500">EU / ایران</div><div className="text-2xl font-black font-mono text-blue-600">{match.eu}</div></div>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center"><div className="text-[11px] text-slate-500">US (Men)</div><div className="text-2xl font-black font-mono">{match.usM}</div></div>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center"><div className="text-[11px] text-slate-500">US (Women)</div><div className="text-2xl font-black font-mono">{match.usW}</div></div>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center"><div className="text-[11px] text-slate-500">UK</div><div className="text-2xl font-black font-mono">{match.uk}</div></div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 7. LOAN COMPARISON ========================= */
function calcLoan(principal: number, annualRate: number, months: number) {
  const r = annualRate / 100 / 12;
  const pmt = r === 0 ? principal / months : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const total = pmt * months;
  return { pmt, total, interest: total - principal };
}

export function LoanComparison({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [a, setA] = useState({ amount: 200000000, rate: 23, months: 36 });
  const [b, setB] = useState({ amount: 200000000, rate: 18, months: 48 });
  const resA = calcLoan(a.amount, a.rate, Math.max(1, a.months));
  const resB = calcLoan(b.amount, b.rate, Math.max(1, b.months));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        { title: isEn ? 'Loan Option A' : 'پیشنهاد وام اول', state: a, set: setA, res: resA, accent: 'blue' },
        { title: isEn ? 'Loan Option B' : 'پیشنهاد وام دوم', state: b, set: setB, res: resB, accent: 'emerald' },
      ].map((item) => (
        <div key={item.title} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold">{item.title}</h3>
          <div>
            <label className="text-xs text-slate-500 block mb-1">{isEn ? 'Principal:' : 'مبلغ وام:'}</label>
            <NumericInput value={item.state.amount} onChange={(v) => item.set({ ...item.state, amount: v })} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500 block mb-1">{isEn ? 'Annual Rate (%):' : 'نرخ سود سالانه (٪):'}</label>
              <input type="number" value={item.state.rate} onChange={(e) => item.set({ ...item.state, rate: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">{isEn ? 'Months:' : 'تعداد اقساط (ماه):'}</label>
              <input type="number" min={1} value={item.state.months} onChange={(e) => item.set({ ...item.state, months: Math.max(1, Number(e.target.value)) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-2 text-xs">
            <div className="flex justify-between"><span>{isEn ? 'Monthly Payment:' : 'قسط ماهانه:'}</span><strong className="font-mono">{fmtNum(item.res.pmt, isEn)}</strong></div>
            <div className="flex justify-between"><span>{isEn ? 'Total Interest:' : 'کل سود:'}</span><strong className="font-mono text-rose-600">{fmtNum(item.res.interest, isEn)}</strong></div>
            <div className="flex justify-between"><span>{isEn ? 'Total Repayment:' : 'کل بازپرداخت:'}</span><strong className="font-mono text-blue-600">{fmtNum(item.res.total, isEn)}</strong></div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ========================= 8. SCIENTIFIC CALCULATOR ========================= */
export function ScientificCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [expr, setExpr] = useState('sin(30 * pi / 180) + sqrt(144)');
  const [output, setOutput] = useState<string>('12.5');

  const evaluate = (input: string) => {
    try {
      const safe = input
        .replace(/\^/g, '**')
        .replace(/\bpi\b/gi, 'Math.PI')
        .replace(/\be\b/g, 'Math.E')
        .replace(/\b(sin|cos|tan|asin|acos|atan|sqrt|abs|log10|log|exp|round|floor|ceil|pow)\b/g, 'Math.$1');
      if (!/^[0-9+\-*/().,\sMathPIEsincoagqrtbexpoundflc]*$/.test(safe)) throw new Error('Invalid');
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${safe})`)();
      setOutput(typeof val === 'number' && isFinite(val) ? String(Number(val.toFixed(10))) : 'Error');
    } catch {
      setOutput(isEn ? 'Invalid expression' : 'عبارت نامعتبر');
    }
  };

  const buttons = ['7', '8', '9', '/', 'sin(', '4', '5', '6', '*', 'cos(', '1', '2', '3', '-', 'tan(', '0', '.', '(', ')', '+', 'sqrt(', '^', 'pi', 'log10(', 'C'];

  return (
    <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
      <input
        type="text"
        dir="ltr"
        value={expr}
        onChange={(e) => setExpr(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && evaluate(expr)}
        className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-base font-bold text-right"
      />
      <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-right font-mono text-2xl font-black text-blue-600 dark:text-blue-400" dir="ltr">
        = {output}
      </div>
      <div className="grid grid-cols-5 gap-2" dir="ltr">
        {buttons.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => {
              if (b === 'C') { setExpr(''); setOutput('0'); }
              else setExpr((prev) => prev + b);
            }}
            className="py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white font-mono text-xs font-bold transition-colors"
          >
            {b}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => evaluate(expr)} className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm">
        {isEn ? 'Calculate (=)' : 'محاسبه (=)'}
      </button>
    </div>
  );
}

/* ========================= 9. INHERITANCE CALCULATOR (IRAN) ========================= */
export function InheritanceCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [estate, setEstate] = useState(10000000000);
  const [deceasedGender, setDeceasedGender] = useState<'male' | 'female'>('male');
  const [hasSpouse, setHasSpouse] = useState(true);
  const [hasFather, setHasFather] = useState(false);
  const [hasMother, setHasMother] = useState(true);
  const [sons, setSons] = useState(1);
  const [daughters, setDaughters] = useState(1);

  const shares = useMemo(() => {
    const hasChildren = sons + daughters > 0;
    const spouseShare = hasSpouse ? (deceasedGender === 'male' ? (hasChildren ? 1 / 8 : 1 / 4) : hasChildren ? 1 / 4 : 1 / 2) : 0;
    const fatherShare = hasFather ? (hasChildren ? 1 / 6 : 0) : 0;
    const motherShare = hasMother ? (hasChildren ? 1 / 6 : 1 / 3) : 0;
    const remainder = Math.max(0, 1 - spouseShare - fatherShare - motherShare);

    const totalChildUnits = sons * 2 + daughters;
    const perSon = totalChildUnits > 0 ? (remainder * 2) / totalChildUnits : 0;
    const perDaughter = totalChildUnits > 0 ? remainder / totalChildUnits : 0;

    return { spouseShare, fatherShare, motherShare, perSon, perDaughter };
  }, [deceasedGender, hasSpouse, hasFather, hasMother, sons, daughters]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Total Net Estate (Toman):' : 'ارزش کل ماترک (تومان):'}</label>
            <NumericInput value={estate} onChange={setEstate} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Deceased Gender:' : 'جنسیت متوفی:'}</label>
            <select value={deceasedGender} onChange={(e) => setDeceasedGender(e.target.value as any)} className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
              <option value="male">{isEn ? 'Male (Husband)' : 'مرد'}</option>
              <option value="female">{isEn ? 'Female (Wife)' : 'زن'}</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={hasSpouse} onChange={(e) => setHasSpouse(e.target.checked)} />{isEn ? 'Living Spouse' : 'همسر در قید حیات'}</label>
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={hasFather} onChange={(e) => setHasFather(e.target.checked)} />{isEn ? 'Living Father' : 'پدر در قید حیات'}</label>
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={hasMother} onChange={(e) => setHasMother(e.target.checked)} />{isEn ? 'Living Mother' : 'مادر در قید حیات'}</label>
        </div>
        <div className="grid grid-cols-2 gap-4 max-w-sm">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Number of Sons:' : 'تعداد پسر:'}</label>
            <input type="number" min={0} value={sons} onChange={(e) => setSons(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Number of Daughters:' : 'تعداد دختر:'}</label>
            <input type="number" min={0} value={daughters} onChange={(e) => setDaughters(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { show: hasSpouse, label: isEn ? 'Spouse Share' : 'سهم همسر', pct: shares.spouseShare },
          { show: hasFather, label: isEn ? 'Father Share' : 'سهم پدر', pct: shares.fatherShare },
          { show: hasMother, label: isEn ? 'Mother Share' : 'سهم مادر', pct: shares.motherShare },
          { show: sons > 0, label: isEn ? 'Each Son Share' : 'سهم هر پسر', pct: shares.perSon },
          { show: daughters > 0, label: isEn ? 'Each Daughter Share' : 'سهم هر دختر', pct: shares.perDaughter },
        ].filter((x) => x.show).map((row) => (
          <div key={row.label} className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xs font-bold text-slate-500">{row.label} ({(row.pct * 100).toFixed(2)}%)</div>
            <div className="mt-2 text-xl font-black font-mono text-blue-600 dark:text-blue-400">{fmtNum(estate * row.pct, isEn)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================= 10. MEHRIEH CALCULATOR ========================= */
const CBI_INDEX: Record<number, number> = {
  1360: 0.25, 1365: 0.54, 1370: 1.56, 1375: 5.5, 1380: 12.8, 1385: 25.4,
  1390: 59.1, 1392: 112.5, 1395: 158.2, 1397: 230.8, 1398: 325.4, 1399: 478.6,
  1400: 700.2, 1401: 1025.0, 1402: 1455.0, 1403: 1960.0, 1404: 2620.0,
};

export function MehriehCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [originalAmount, setOriginalAmount] = useState(5000000);
  const [marriageYear, setMarriageYear] = useState(1380);
  const [targetYear, setTargetYear] = useState(1404);

  const idxStart = CBI_INDEX[marriageYear] || 12.8;
  const idxEnd = CBI_INDEX[targetYear] || 2620.0;
  const adjusted = originalAmount * (idxEnd / idxStart);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Original Mehrieh (Toman):' : 'مبلغ مهریه در عقدنامه (تومان):'}</label>
          <NumericInput value={originalAmount} onChange={setOriginalAmount} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Marriage Year (Jalali):' : 'سال عقد (شمسی):'}</label>
          <select value={marriageYear} onChange={(e) => setMarriageYear(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold">
            {Object.keys(CBI_INDEX).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Calculation Year:' : 'سال محاسبه:'}</label>
          <select value={targetYear} onChange={(e) => setTargetYear(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold">
            {Object.keys(CBI_INDEX).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-center space-y-1">
        <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{isEn ? 'Inflation-Adjusted Mehrieh Value' : 'ارزش تقریبی مهریه به نرخ روز'}</div>
        <div className="text-3xl font-black font-mono text-blue-600 dark:text-blue-400">{fmtNum(adjusted, isEn)} <span className="text-sm font-normal">{isEn ? 'Toman' : 'تومان'}</span></div>
      </div>
    </div>
  );
}

/* ========================= 11. DIYEH CALCULATOR ========================= */
export function DiyehCalculator({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [fullDiyeh, setFullDiyeh] = useState(1600000000); // 1.6B Toman (1404)
  const [haramMonth, setHaramMonth] = useState(false);
  const [percent, setPercent] = useState(10);

  const base = haramMonth ? fullDiyeh * (4 / 3) : fullDiyeh;
  const amount = base * (percent / 100);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Full Annual Diyeh Base (Editable):' : 'نرخ دیه کامل سال (قابل ویرایش):'}</label>
            <NumericInput value={fullDiyeh} onChange={setFullDiyeh} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Injury Percentage (%):' : 'درصد دیه تعیین‌شده (٪):'}</label>
            <input type="number" step="0.5" min={0} max={200} value={percent} onChange={(e) => setPercent(Math.max(0, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input type="checkbox" checked={haramMonth} onChange={(e) => setHaramMonth(e.target.checked)} className="rounded text-blue-600" />
          <span>{isEn ? 'Haram Month (+1/3 Increase)' : 'ماه حرام (افزایش یک‌سوم دیه — ذیقعده، ذیحجه، محرم، رجب)'}</span>
        </label>
      </div>
      <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
        <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{isEn ? 'Calculated Diyeh Amount' : 'مبلغ دیه محاسبه‌شده'}</div>
        <div className="mt-2 text-3xl font-black font-mono text-blue-600 dark:text-blue-400">{fmtNum(amount, isEn)} <span className="text-sm font-normal">{isEn ? 'Toman' : 'تومان'}</span></div>
      </div>
    </div>
  );
}

/* ========================= 12. VOLUMETRIC WEIGHT ========================= */
export function VolumetricWeight({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [l, setL] = useState(40);
  const [w, setW] = useState(30);
  const [h, setH] = useState(25);
  const [actualKg, setActualKg] = useState(3.5);
  const [divisor, setDivisor] = useState(5000);

  const volKg = (l * w * h) / divisor;
  const chargeableKg = Math.max(actualKg, volKg);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: isEn ? 'Length (cm)' : 'طول (cm)', val: l, set: setL },
          { label: isEn ? 'Width (cm)' : 'عرض (cm)', val: w, set: setW },
          { label: isEn ? 'Height (cm)' : 'ارتفاع (cm)', val: h, set: setH },
          { label: isEn ? 'Actual Weight (kg)' : 'وزن واقعی (kg)', val: actualKg, set: setActualKg },
        ].map((f) => (
          <div key={f.label}>
            <label className="block text-xs font-bold text-slate-500 mb-1">{f.label}</label>
            <input type="number" step="0.5" min={0} value={f.val} onChange={(e) => f.set(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold" />
          </div>
        ))}
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Divisor' : 'ضریب پستی'}</label>
          <select value={divisor} onChange={(e) => setDivisor(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold">
            <option value={5000}>5000 (پست / DHL)</option>
            <option value={6000}>6000 (تیپاکس / هوایی)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 text-center">
          <div className="text-xs font-bold text-slate-500">{isEn ? 'Volumetric Weight' : 'وزن حجمی محاسبه‌شده'}</div>
          <div className="mt-2 text-3xl font-black font-mono">{volKg.toFixed(2)} kg</div>
        </div>
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
          <div className="text-xs font-bold text-blue-700">{isEn ? 'Chargeable Shipping Weight' : 'وزن مبنای کرایه ارسال'}</div>
          <div className="mt-2 text-3xl font-black font-mono text-blue-600">{chargeableKg.toFixed(2)} kg</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 13. INSTALLMENT REAL RATE ========================= */
export function InstallmentRateCalc({ locale = 'fa' }: ToolProps) {
  const isEn = locale === 'en';
  const [cashPrice, setCashPrice] = useState(30000000);
  const [downPayment, setDownPayment] = useState(6000000);
  const [monthlyPayment, setMonthlyPayment] = useState(2600000);
  const [months, setMonths] = useState(12);

  const financed = Math.max(1, cashPrice - downPayment);
  const totalPaid = downPayment + monthlyPayment * months;
  const extraCost = totalPaid - cashPrice;
  const monthlySimpleRate = ((extraCost / financed) / Math.max(1, months)) * 100;
  const annualSimpleRate = monthlySimpleRate * 12;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Cash Price:' : 'قیمت نقدی کالا:'}</label>
          <NumericInput value={cashPrice} onChange={setCashPrice} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Down Payment:' : 'پیش‌پرداخت:'}</label>
          <NumericInput value={downPayment} onChange={setDownPayment} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Monthly Installment:' : 'مبلغ هر قسط:'}</label>
          <NumericInput value={monthlyPayment} onChange={setMonthlyPayment} unit={isEn ? 'Toman' : 'تومان'} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">{isEn ? 'Installment Months:' : 'تعداد اقساط (ماه):'}</label>
          <input type="number" min={1} value={months} onChange={(e) => setMonths(Math.max(1, Number(e.target.value)))} className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 text-center">
          <div className="text-xs font-bold text-slate-500">{isEn ? 'Total Installment Cost' : 'کل پرداختی اقساطی'}</div>
          <div className="mt-2 text-2xl font-black font-mono">{fmtNum(totalPaid, isEn)}</div>
        </div>
        <div className="p-5 rounded-3xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 text-center">
          <div className="text-xs font-bold text-rose-700">{isEn ? 'Extra Interest Paid' : 'اختلاف نقد و اقساط (سود)'}</div>
          <div className="mt-2 text-2xl font-black font-mono text-rose-600">{fmtNum(extraCost, isEn)}</div>
        </div>
        <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 text-center">
          <div className="text-xs font-bold text-blue-700">{isEn ? 'Effective Monthly / Annual Rate' : 'نرخ سود ماهانه / سالانه'}</div>
          <div className="mt-2 text-xl font-black font-mono text-blue-600">{monthlySimpleRate.toFixed(1)}% / {annualSimpleRate.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}
