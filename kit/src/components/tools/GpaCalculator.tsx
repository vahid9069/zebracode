'use client';

import React, { useState, useMemo } from 'react';
import { GraduationCap, Plus, Trash2 } from 'lucide-react';

interface CourseRow {
  id: string;
  name: string;
  grade: number;
  credits: number;
}

interface GpaCalculatorProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function GpaCalculator({ locale = 'fa' }: GpaCalculatorProps) {
  const isEn = locale === 'en';
  const [courses, setCourses] = useState<CourseRow[]>([
    { id: '1', name: isEn ? 'Mathematics' : 'ریاضی عمومی', grade: 18, credits: 3 },
    { id: '2', name: isEn ? 'Physics' : 'فیزیک', grade: 16.5, credits: 3 },
    { id: '3', name: isEn ? 'Programming' : 'برنامه‌نویسی', grade: 19.5, credits: 4 },
  ]);

  const addCourse = () => {
    setCourses((prev) => [...prev, { id: String(Date.now()), name: '', grade: 17, credits: 2 }]);
  };

  const removeCourse = (id: string) => {
    setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  };

  const updateCourse = (id: string, patch: Partial<CourseRow>) => {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const result = useMemo(() => {
    let totalCredits = 0;
    let weightedSum = 0;
    for (const c of courses) {
      const cr = Math.max(0, Number(c.credits) || 0);
      const gr = Math.max(0, Math.min(20, Number(c.grade) || 0));
      totalCredits += cr;
      weightedSum += cr * gr;
    }
    const gpa20 = totalCredits > 0 ? weightedSum / totalCredits : 0;
    const gpa4 = (gpa20 / 20) * 4;
    return { totalCredits, gpa20, gpa4 };
  }, [courses]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {isEn ? 'Courses, Grades (0-20) & Credits' : 'لیست دروس، نمرات (از ۲۰) و تعداد واحد:'}
            </h3>
          </div>
          <button
            type="button"
            onClick={addCourse}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Add Course' : 'افزودن درس'}</span>
          </button>
        </div>

        <div className="space-y-3">
          {courses.map((c, idx) => (
            <div key={c.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => updateCourse(c.id, { name: e.target.value })}
                  placeholder={isEn ? `Course #${idx + 1}` : `نام درس ${idx + 1}`}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[10px] text-slate-400 block mb-0.5">{isEn ? 'Grade (0-20)' : 'نمره (۰ تا ۲۰)'}</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.25}
                  value={c.grade}
                  onChange={(e) => updateCourse(c.id, { grade: Math.max(0, Math.min(20, Number(e.target.value))) })}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[10px] text-slate-400 block mb-0.5">{isEn ? 'Credits / Weight' : 'تعداد واحد / ضریب'}</label>
                <input
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={c.credits}
                  onChange={(e) => updateCourse(c.id, { credits: Math.max(0, Number(e.target.value)) })}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button type="button" onClick={() => removeCourse(c.id)} disabled={courses.length <= 1} className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-center">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-300 block">{isEn ? 'Weighted GPA (0-20)' : 'معدل کل (از ۲۰)'}</span>
          <div className="mt-2 text-3xl font-black font-mono text-blue-600 dark:text-blue-400">{result.gpa20.toFixed(2)}</div>
        </div>
        <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-center">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">{isEn ? 'Equivalent GPA (4.0 Scale)' : 'معادل معدل (سیستم ۴.۰)'}</span>
          <div className="mt-2 text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">{result.gpa4.toFixed(2)}</div>
        </div>
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <span className="text-xs font-bold text-slate-500 block">{isEn ? 'Total Credits' : 'مجموع واحدها'}</span>
          <div className="mt-2 text-3xl font-black font-mono text-slate-800 dark:text-slate-100">{result.totalCredits}</div>
        </div>
      </div>
    </div>
  );
}
