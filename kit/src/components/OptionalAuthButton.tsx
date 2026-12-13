'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { User, LogOut, X, Mail, KeyRound, CheckCircle2 } from 'lucide-react';

interface OptionalAuthButtonProps {
  locale?: 'fa' | 'en';
}

const API_BASE = (process.env.NEXT_PUBLIC_CORE_API_URL || 'https://api.zebracode.ir/core/api/v1').replace(/\/+$/, '');
const TOKEN_KEY = 'zebracode_auth_token';

export function OptionalAuthButton({ locale = 'fa' }: OptionalAuthButtonProps) {
  const isEn = locale === 'en';
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    const syncUser = () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setUser(null);
        return;
      }
      fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.user) setUser(data.user);
          else {
            localStorage.removeItem(TOKEN_KEY);
            setUser(null);
          }
        })
        .catch(() => {});
    };

    syncUser();
    window.addEventListener('zebracode-auth-change', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('zebracode-auth-change', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: email.trim(), locale }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed');
      setStep('code');
    } catch (err: any) {
      setError(err?.message || (isEn ? 'Could not send login code.' : 'ارسال کد ورود ممکن نشد.'));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), device_name: 'zebracode-kit-web' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) throw new Error(data.message || 'Invalid code');
      localStorage.setItem(TOKEN_KEY, data.token);
      window.dispatchEvent(new Event('zebracode-auth-change'));
      setUser(data.user);
      setOpen(false);
      setStep('email');
      setCode('');
    } catch (err: any) {
      setError(err?.message || (isEn ? 'Invalid or expired code.' : 'کد نامعتبر یا منقضی شده است.'));
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      }).catch(() => {});
    }
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event('zebracode-auth-change'));
    setUser(null);
  };

  if (user) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-900">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="max-w-28 truncate">{user.name}</span>
        </span>
        <button
          type="button"
          onClick={logout}
          title={isEn ? 'Sign Out' : 'خروج'}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-600 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setOpen(true); setError(''); }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 transition-all"
      >
        <User className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isEn ? 'Sign In' : 'ورود اختیاری'}</span>
      </button>

      {open && mounted && createPortal(
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {isEn ? 'Optional Cloud Account' : 'ورود اختیاری (ذخیره ابری اسناد)'}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isEn ? 'Close' : 'بستن'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {isEn
                ? 'Sign in with a 6-digit email code only if you want to save resumes, invoices, and notes across devices.'
                : 'فقط اگر می‌خواهید رزومه، فاکتور و یادداشت‌هایتان بین دستگاه‌ها ذخیره شود، با کد ۶ رقمی ایمیل وارد شوید.'}
            </p>

            {step === 'email' ? (
              <form onSubmit={requestOtp} className="space-y-3">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs font-mono font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
                {error && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{error}</p>}
                <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60 transition-colors cursor-pointer">
                  {loading ? (isEn ? 'Sending Code...' : 'در حال ارسال کد...') : (isEn ? 'Send 6-Digit Code' : 'ارسال کد ۶ رقمی به ایمیل')}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyOtp} className="space-y-3">
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    dir="ltr"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-center text-base tracking-widest font-mono font-black focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {error && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{error}</p>}
                <button type="submit" disabled={loading || code.length !== 6} className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 transition-colors cursor-pointer">
                  {loading ? (isEn ? 'Verifying...' : 'در حال بررسی...') : (isEn ? 'Verify & Sign In' : 'تایید و ورود')}
                </button>
                <button type="button" onClick={() => setStep('email')} className="w-full text-xs text-slate-500 dark:text-slate-400 hover:underline cursor-pointer">
                  {isEn ? 'Change email' : 'تغییر ایمیل'}
                </button>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
