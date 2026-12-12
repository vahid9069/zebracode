'use client';

import React, { useState, useMemo } from 'react';
import { Users, Plus, Trash2, ArrowRight, ArrowLeft } from 'lucide-react';
import { NumericInput } from '@/components/ui/NumericInput';

interface BillSplitterProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

interface Member {
  id: string;
  name: string;
  paid: number;
}

export function BillSplitter({ locale = 'fa' }: BillSplitterProps) {
  const isEn = locale === 'en';
  const [members, setMembers] = useState<Member[]>([
    { id: '1', name: isEn ? 'Ali' : 'علی', paid: 1200000 },
    { id: '2', name: isEn ? 'Sara' : 'سارا', paid: 450000 },
    { id: '3', name: isEn ? 'Reza' : 'رضا', paid: 150000 },
  ]);

  const addMember = () => {
    setMembers((prev) => [
      ...prev,
      { id: String(Date.now()), name: isEn ? `Person ${prev.length + 1}` : `نفر ${prev.length + 1}`, paid: 0 },
    ]);
  };

  const removeMember = (id: string) => {
    setMembers((prev) => (prev.length > 2 ? prev.filter((m) => m.id !== id) : prev));
  };

  const updateMember = (id: string, patch: Partial<Member>) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const settlement = useMemo(() => {
    const total = members.reduce((sum, m) => sum + (Number(m.paid) || 0), 0);
    const share = members.length > 0 ? total / members.length : 0;

    const balances = members.map((m) => ({
      name: m.name.trim() || '—',
      balance: (Number(m.paid) || 0) - share,
    }));

    const debtors = balances.filter((b) => b.balance < -1).map((b) => ({ name: b.name, amount: -b.balance }));
    const creditors = balances.filter((b) => b.balance > 1).map((b) => ({ name: b.name, amount: b.balance }));

    const transfers: Array<{ from: string; to: string; amount: number }> = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amount = Math.min(debtors[i].amount, creditors[j].amount);
      if (amount > 1) {
        transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(amount) });
      }
      debtors[i].amount -= amount;
      creditors[j].amount -= amount;
      if (debtors[i].amount <= 1) i++;
      if (creditors[j].amount <= 1) j++;
    }

    return { total: Math.round(total), share: Math.round(share), transfers };
  }, [members]);

  const fmt = (n: number) => (isEn ? n.toLocaleString('en-US') : n.toLocaleString('fa-IR'));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {isEn ? 'Group Members & Amounts Paid' : 'افراد گروه و مبلغی که هر نفر خرج کرده:'}
            </h3>
          </div>
          <button
            type="button"
            onClick={addMember}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Add Person' : 'افزودن نفر'}</span>
          </button>
        </div>

        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={m.name}
                  onChange={(e) => updateMember(m.id, { name: e.target.value })}
                  placeholder={isEn ? 'Name' : 'نام فرد'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-6">
                <NumericInput value={m.paid} onChange={(val) => updateMember(m.id, { paid: val })} unit={isEn ? 'Toman' : 'تومان'} />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button type="button" onClick={() => removeMember(m.id)} disabled={members.length <= 2} className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <span className="text-xs font-bold text-slate-500 block">{isEn ? 'Total Group Spending' : 'مجموع کل هزینه‌ها'}</span>
          <div className="mt-2 text-2xl sm:text-3xl font-black font-mono text-slate-800 dark:text-slate-100">
            {fmt(settlement.total)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-300 block">{isEn ? 'Equal Share per Person' : 'دنگ مساوی هر نفر'}</span>
          <div className="mt-2 text-2xl sm:text-3xl font-black font-mono text-blue-600 dark:text-blue-400">
            {fmt(settlement.share)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
          {isEn ? 'Optimal Settlement Plan (Minimum Transfers):' : 'برنامه تسویه حساب (کمترین تعداد کارت‌به‌کارت):'}
        </h4>
        {settlement.transfers.length === 0 ? (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
            {isEn ? 'Everyone is already settled!' : 'همه افراد بی‌حساب هستند و نیازی به انتقال وجه نیست!'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {settlement.transfers.map((t, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">{t.from}</span>
                  {isEn ? <ArrowRight className="w-4 h-4 text-slate-400" /> : <ArrowLeft className="w-4 h-4 text-slate-400" />}
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">{t.to}</span>
                </div>
                <div className="text-base font-black font-mono text-emerald-700 dark:text-emerald-400">
                  {fmt(t.amount)} <span className="text-xs font-normal">{isEn ? 'Toman' : 'تومان'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
