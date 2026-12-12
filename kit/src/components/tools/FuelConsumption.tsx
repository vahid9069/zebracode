'use client';

import React, { useState } from 'react';
import { Fuel, Gauge } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface FuelConsumptionProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function FuelConsumption({ locale = 'fa' }: FuelConsumptionProps) {
  const isEn = locale === 'en';
  const [distanceKm, setDistanceKm] = useState<number>(450);
  const [fuelLiters, setFuelLiters] = useState<number>(34);
  const [pricePerLiter, setPricePerLiter] = useState<number>(3000);

  const lPer100 = distanceKm > 0 ? (fuelLiters / distanceKm) * 100 : 0;
  const kmPerLiter = fuelLiters > 0 ? distanceKm / fuelLiters : 0;
  const totalCost = Math.round(fuelLiters * pricePerLiter);
  const costPer100Km = Math.round(lPer100 * pricePerLiter);

  const fmt = (n: number) => (isEn ? n.toLocaleString('en-US') : n.toLocaleString('fa-IR'));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Fuel className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {isEn ? 'Trip Distance & Fuel Details' : 'مشخصات مسافت و سوخت مصرفی:'}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Distance Driven (km):' : 'مسافت طی‌شده (کیلومتر):'}
            </label>
            <input
              type="number"
              min={1}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value)))}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Fuel Used (Liters):' : 'بنزین مصرف‌شده (لیتر):'}
            </label>
            <input
              type="number"
              min={0.1}
              step={0.5}
              value={fuelLiters}
              onChange={(e) => setFuelLiters(Math.max(0.1, Number(e.target.value)))}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {isEn ? 'Fuel Price per Liter:' : 'قیمت هر لیتر بنزین (تومان):'}
            </label>
            <NumericInput value={pricePerLiter} onChange={setPricePerLiter} unit={isEn ? 'Toman' : 'تومان'} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center justify-center gap-1">
            <Gauge className="w-4 h-4" />
            {isEn ? 'Consumption (L / 100km)' : 'مصرف سوخت (لیتر در ۱۰۰ کیلومتر)'}
          </span>
          <div className="mt-2 text-3xl font-black font-mono text-blue-600 dark:text-blue-400">
            {lPer100.toFixed(2)} <span className="text-xs font-normal">{isEn ? 'L' : 'لیتر'}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {isEn ? `${kmPerLiter.toFixed(1)} km per liter` : `هر لیتر حدود ${kmPerLiter.toFixed(1)} کیلومتر`}
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-center">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">
            {isEn ? 'Total Trip Fuel Cost' : 'هزینه کل سوخت این مسیر'}
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {fmt(totalCost)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-center">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-300 block">
            {isEn ? 'Cost per 100 km' : 'هزینه هر ۱۰۰ کیلومتر'}
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-400">
            {fmt(costPer100Km)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
