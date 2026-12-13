'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { User, LogOut, X, Mail, KeyRound, CheckCircle2 } from 'lucide-react';

interface OptionalAuthButtonProps {
  locale?: 'fa' | 'en';
  compact?: boolean;
}

const API_BASE = (process.env.NEXT_PUBLIC_CORE_API_URL || 'https://api.zebracode.ir/core/api/v1').replace(/\/+$/, '');
const TOKEN_KEY = 'zebracode_auth_token';

export function OptionalAuthButton({ locale = 'fa', compact = true }: OptionalAuthButtonProps) {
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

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
        body: JSON.stringify({ email: email.trim(), code: code.trim(), device_name: 'zebracode-dev-web' }),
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
        <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="max-w-28 truncate">{user.name}</span>
        </span>
        <button
          type="button"
          onClick={logout}
          title={isEn ? 'Sign Out' : 'خروج'}
          aria-label={isEn ? 'Sign Out' : 'خروج'}
          className="flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface-raised p-2 text-text-muted transition-colors hover:border-rose-500/40 hover:text-rose-500 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setOpen(true); setError(''); }}
        className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface-raised px-2.5 py-1.5 text-xs font-bold text-text-muted transition-colors hover:bg-action-soft hover:text-action dark:hover:text-focus cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <User className="h-4 w-4 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isEn ? 'Sign In' : 'ورود اختیاری'}
        </span>
      </button>

      {open && mounted && createPortal(
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border-strong bg-surface p-6 text-text shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-text">
                {isEn ? 'Optional Cloud Account' : 'ورود اختیاری (حساب کاربری زبراکد)'}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isEn ? 'Close' : 'بستن'}
                className="rounded-lg p-1.5 text-text-muted hover:bg-action-soft hover:text-text transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              {isEn
                ? 'Sign in with a 6-digit email code only if you want to sync saved documents and preferences across ZebraCode tools.'
                : 'فقط در صورت تمایل به همگام‌سازی اسناد و تنظیمات بین ابزارهای زبراکد، با کد ۶ رقمی ایمیل وارد شوید.'}
            </p>

            {step === 'email' ? (
              <form onSubmit={requestOtp} className="space-y-3">
                <div className="relative">
                  <Mail className="h-4 w-4 text-text-muted absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-border-strong bg-surface-inset pl-10 pr-3.5 py-2.5 text-xs font-mono font-bold text-text placeholder:text-text-muted focus:outline-none focus:border-action"
                  />
                </div>
                {error && <p className="text-xs font-bold text-rose-500">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loading ? (isEn ? 'Sending Code...' : 'در حال ارسال کد...') : (isEn ? 'Send 6-Digit Code' : 'ارسال کد ۶ رقمی به ایمیل')}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyOtp} className="space-y-3">
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-text-muted absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    dir="ltr"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-border-strong bg-surface-inset pl-10 pr-3.5 py-2.5 text-center text-base tracking-widest font-mono font-black text-text placeholder:text-text-muted focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {error && <p className="text-xs font-bold text-rose-500">{error}</p>}
                <button
                  type="submit"
                  disabled={loading || code.length !== 6}
                  className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? (isEn ? 'Verifying...' : 'در حال بررسی...') : (isEn ? 'Verify & Sign In' : 'تایید و ورود')}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="w-full text-xs text-text-muted hover:underline cursor-pointer"
                >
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
