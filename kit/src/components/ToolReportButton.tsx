'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X, Send, CheckCircle2, AlertCircle } from 'lucide-react';

interface ToolReportButtonProps {
  site: 'kit' | 'main';
  toolSlug: string;
  toolTitle: string;
  locale?: 'fa' | 'en';
}

const API_BASE = (process.env.NEXT_PUBLIC_CORE_API_URL || 'https://api.zebracode.ir/core/api/v1').replace(/\/+$/, '');

export function ToolReportButton({ site, toolSlug, toolTitle, locale = 'fa' }: ToolReportButtonProps) {
  const isEn = locale === 'en';
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'bug' | 'calc' | 'ui' | 'suggestion'>('bug');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 6) {
      setStatus('error');
      setErrorMsg(isEn ? 'Please enter at least 6 characters.' : 'لطفاً حداقل ۶ کاراکتر توضیح بنویسید.');
      return;
    }

    // Client-side 60s anti-spam cooldown
    const cooldownKey = `zc_report_cd_${toolSlug}`;
    const lastSent = Number(localStorage.getItem(cooldownKey) || 0);
    if (Date.now() - lastSent < 60_000) {
      setStatus('error');
      setErrorMsg(isEn ? 'Please wait 1 minute before sending another report.' : 'لطفاً ۱ دقیقه قبل از ارسال گزارش بعدی صبر کنید.');
      return;
    }

    setSubmitting(true);
    setStatus('idle');
    setErrorMsg('');

    try {
      const token = localStorage.getItem('zebracode_auth_token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/reports`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          site,
          tool_slug: toolSlug,
          locale,
          type,
          message: message.trim(),
          page_url: window.location.href,
          website: honeypot,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Request failed');
      }

      localStorage.setItem(cooldownKey, String(Date.now()));
      setStatus('success');
      setMessage('');
    } catch {
      setStatus('error');
      setErrorMsg(isEn ? 'Could not send report right now. Please try again later.' : 'ارسال گزارش در حال حاضر ممکن نشد. لطفاً کمی بعد دوباره تلاش کنید.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-2">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => { setOpen(true); setStatus('idle'); setErrorMsg(''); }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
        >
          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isEn ? 'Report an issue or suggest improvement' : 'گزارش خطا یا پیشنهاد برای این ابزار'}</span>
        </button>
      </div>

      {open && mounted && createPortal(
        <div dir={isEn ? 'ltr' : 'rtl'} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {isEn ? 'Report Issue / Feedback' : 'ثبت گزارش خطا یا پیشنهاد'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">{toolTitle}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {status === 'success' ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{isEn ? 'Thank you! Your report has been recorded.' : 'ممنون! گزارش شما با موفقیت ثبت شد و بررسی می‌شود.'}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Hidden honeypot field for bots */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isEn ? 'Issue Type:' : 'نوع گزارش:'}
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="bug">{isEn ? 'Bug / Not Working' : 'خطا و کار نکردن ابزار'}</option>
                    <option value="calc">{isEn ? 'Wrong Calculation / Formula' : 'اشتباه در محاسبه یا فرمول'}</option>
                    <option value="ui">{isEn ? 'Display / Mobile Layout Issue' : 'مشکل ظاهری یا نمایش در موبایل'}</option>
                    <option value="suggestion">{isEn ? 'Feature Suggestion' : 'پیشنهاد قابلیت جدید'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isEn ? 'Description (no personal tool data is sent):' : 'توضیحات شما (اطلاعات ورودی ابزار ارسال نمی‌شود):'}
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={6}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={isEn ? 'Describe what happened or what could be improved...' : 'توضیح دهید چه خطایی دیدید یا چه پیشنهادی دارید...'}
                    className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                  />
                </div>

                {status === 'error' && errorMsg && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? (isEn ? 'Sending...' : 'در حال ارسال...') : (isEn ? 'Submit Report' : 'ارسال گزارش')}</span>
                </button>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
