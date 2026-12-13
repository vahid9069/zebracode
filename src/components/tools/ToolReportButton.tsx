'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X, Send, CheckCircle2, AlertCircle } from 'lucide-react';

interface ToolReportButtonProps {
  toolSlug: string;
  toolTitle: string;
  locale?: 'fa' | 'en';
}

const API_BASE = (process.env.NEXT_PUBLIC_CORE_API_URL || 'https://api.zebracode.ir/core/api/v1').replace(/\/+$/, '');

export function ToolReportButton({ toolSlug, toolTitle, locale = 'fa' }: ToolReportButtonProps) {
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

    const cooldownKey = `zc_main_report_cd_${toolSlug}`;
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
      const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/reports`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          site: 'main',
          tool_slug: toolSlug,
          locale,
          type,
          message: message.trim(),
          page_url: window.location.href,
          website: honeypot,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      localStorage.setItem(cooldownKey, String(Date.now()));
      setStatus('success');
      setMessage('');
    } catch {
      setStatus('error');
      setErrorMsg(isEn ? 'Could not submit report right now.' : 'ارسال گزارش در حال حاضر ممکن نشد.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => { setOpen(true); setStatus('idle'); setErrorMsg(''); }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-muted transition-colors hover:border-rose-500/50 hover:text-rose-500"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isEn ? 'Report an issue with this tool' : 'گزارش خطا یا پیشنهاد برای این ابزار'}</span>
        </button>
      </div>

      {open && mounted && createPortal(
        <div dir={isEn ? 'ltr' : 'rtl'} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-text">{isEn ? 'Report Issue / Feedback' : 'ثبت گزارش خطا یا پیشنهاد'}</h3>
                <p className="mt-0.5 text-xs text-text-muted">{toolTitle}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-text-muted hover:text-text">
                <X className="h-4 w-4" />
              </button>
            </div>

            {status === 'success' ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{isEn ? 'Thank you! Your report has been recorded.' : 'ممنون! گزارش شما با موفقیت ثبت شد.'}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <input type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" aria-hidden="true" />
                <select value={type} onChange={(e) => setType(e.target.value as any)} className="w-full rounded-xl border border-border bg-surface-inset px-3.5 py-2.5 text-xs font-bold text-text">
                  <option value="bug">{isEn ? 'Bug / Conversion Error' : 'خطا در تبدیل یا عملکرد'}</option>
                  <option value="calc">{isEn ? 'Incorrect Output' : 'خروجی نادرست'}</option>
                  <option value="ui">{isEn ? 'UI / Layout Issue' : 'مشکل ظاهری'}</option>
                  <option value="suggestion">{isEn ? 'Feature Suggestion' : 'پیشنهاد ویژگی جدید'}</option>
                </select>
                <textarea
                  rows={4}
                  required
                  minLength={6}
                  maxLength={1500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isEn ? 'Describe the bug or suggestion...' : 'توضیح خطا یا پیشنهاد خود را بنویسید...'}
                  className="w-full rounded-xl border border-border bg-surface-inset p-3.5 text-xs text-text"
                />
                {status === 'error' && errorMsg && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-500">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60">
                  <Send className="h-3.5 w-3.5" />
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
