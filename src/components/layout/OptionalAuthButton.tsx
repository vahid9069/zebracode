'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  User,
  LogOut,
  X,
  Mail,
  KeyRound,
  ShieldCheck,
  Cloud,
  ChevronDown,
  Trash2,
  Loader2,
  Lock,
  FileText,
  RefreshCw,
} from 'lucide-react';

interface OptionalAuthButtonProps {
  locale?: 'fa' | 'en';
  compact?: boolean;
}

interface CloudDocSummary {
  id: number;
  site: 'main' | 'kit';
  tool_slug: string;
  title: string;
  payload_bytes?: number;
  updated_at?: string;
  updated_at_jalali?: string | null;
}

const API_BASE = (process.env.NEXT_PUBLIC_CORE_API_URL || 'https://api.zebracode.ir/core/api/v1').replace(/\/+$/, '');
const TOKEN_KEY = 'zebracode_auth_token';
const MAX_DOCS = 25;

const TOOL_LABELS_FA: Record<string, string> = {
  'resume-builder': 'رزومه‌ساز',
  'invoice-generator': 'فاکتورساز',
  'quick-notes': 'یادداشت سریع',
  'weekly-schedule': 'برنامه هفتگی',
  favorites: 'ابزارهای نشان‌شده',
};

const TOOL_LABELS_EN: Record<string, string> = {
  'resume-builder': 'Resume Builder',
  'invoice-generator': 'Invoice Generator',
  'quick-notes': 'Quick Notes',
  'weekly-schedule': 'Weekly Schedule',
  favorites: 'Favorite Tools',
};

export function OptionalAuthButton({ locale = 'fa', compact = true }: OptionalAuthButtonProps) {
  const isEn = locale === 'en';
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  const [docs, setDocs] = useState<CloudDocSummary[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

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

  const fetchAccountDocs = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    setDocsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/documents`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = await res.json();
      setDocs(Array.isArray(data?.documents) ? data.documents : []);
    } catch {
      // ignore silently
    } finally {
      setDocsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (accountOpen) {
      fetchAccountDocs();
    }
  }, [accountOpen, fetchAccountDocs]);

  useEffect(() => {
    if (!open && !accountOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, accountOpen]);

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

  const deleteDoc = async (id: number) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${API_BASE}/documents/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (res.ok) {
        setDocs((prev) => prev.filter((d) => d.id !== id));
      }
    } catch {
      // ignore
    } finally {
      setDeletingId(null);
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
    setAccountOpen(false);
    setUser(null);
    setDocs([]);
  };

  const getToolLabel = (slug: string) =>
    (isEn ? TOOL_LABELS_EN[slug] : TOOL_LABELS_FA[slug]) || slug;

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  if (user) {
    const initial = (user.name || user.email || 'U').trim().charAt(0).toUpperCase();
    const usagePercent = Math.min(100, Math.round((docs.length / MAX_DOCS) * 100));

    return (
      <>
        <button
          type="button"
          onClick={() => setAccountOpen(true)}
          title={isEn ? 'Account & Cloud Privacy' : 'حساب کاربری و مدیریت اسناد ابری'}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-black text-white">
            {initial}
          </span>
          <span className={compact ? 'hidden sm:inline max-w-28 truncate' : 'max-w-36 truncate'}>
            {user.name}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
        </button>

        {accountOpen && mounted && createPortal(
          <div
            dir={isEn ? 'ltr' : 'rtl'}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
            onClick={() => setAccountOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-border-strong bg-surface text-text shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* هدر پروفایل */}
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border bg-surface-inset/70">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-black text-white shadow-sm">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-text truncate">{user.name}</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        <Cloud className="h-3 w-3" />
                        {isEn ? 'Connected' : 'متصل'}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-muted font-mono truncate" dir="ltr">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAccountOpen(false)}
                  aria-label={isEn ? 'Close' : 'بستن'}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-action-soft hover:text-text transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* کارت شفافیت حریم خصوصی */}
                <div className="rounded-xl border border-border bg-surface-inset/80 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-text">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{isEn ? 'Data & Privacy Transparency' : 'شفافیت کامل داده‌ها و حریم خصوصی'}</span>
                  </div>
                  <ul className="space-y-2 text-[11px] leading-relaxed text-text-muted">
                    <li className="flex items-start gap-2">
                      <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-text">
                          {isEn ? 'Never sent to server:' : 'هرگز به سرور ارسال نمی‌شود:'}
                        </strong>{' '}
                        {isEn
                          ? 'Developer tool inputs (JSON, JWT, SQL, passwords, keys, code) run 100% locally in your browser.'
                          : 'ورودی ابزارهای توسعه‌دهنده (JSON، JWT، کدها، رمزها و کلیدها) ۱۰۰٪ در مرورگر شما پردازش می‌شوند.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Cloud className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-text">
                          {isEn ? 'Saved only when you click Save:' : 'ذخیره فقط با کلیک خودتان:'}
                        </strong>{' '}
                        {isEn
                          ? 'Only pinned favorite tools and cloud documents you explicitly save (such as Resume, Invoice, Notes).'
                          : 'فقط ابزارهای نشان‌شده (علاقه‌مندی‌ها) و اسنادی که خودتان دکمه «ذخیره ابری» را بزنید (مثل رزومه، فاکتور، یادداشت).'}
                      </span>
                    </li>
                  </ul>
                </div>

                {/* لیست زنده اسناد ابری کاربر */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <h4 className="text-xs font-bold text-text">
                        {isEn ? 'Your Cloud Data' : 'داده‌های ذخیره شده روی سرور'}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-text-muted">
                        {docs.length} / {MAX_DOCS}
                      </span>
                      <button
                        type="button"
                        onClick={fetchAccountDocs}
                        disabled={docsLoading}
                        title={isEn ? 'Refresh' : 'بروزرسانی'}
                        className="rounded-md p-1 text-text-muted hover:bg-action-soft hover:text-action transition-colors cursor-pointer"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${docsLoading ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* نوار ظرفیت */}
                  <div className="h-1.5 w-full rounded-full bg-surface-inset overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>

                  {docsLoading ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-text-muted">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                      <span>{isEn ? 'Loading your cloud data...' : 'در حال بارگذاری داده‌های ابری...'}</span>
                    </div>
                  ) : docs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border-strong py-5 px-4 text-center text-xs text-text-muted">
                      {isEn
                        ? 'Nothing is stored on the server for your account yet.'
                        : 'هیچ سندی روی سرور برای حساب شما ذخیره نشده است.'}
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {docs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-border bg-surface-raised"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-text truncate max-w-44">
                                {doc.title}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                {getToolLabel(doc.tool_slug)}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-inset text-text-muted">
                                {doc.site === 'kit' ? (isEn ? 'Kit' : 'عمومی') : (isEn ? 'Dev' : 'توسعه‌دهنده')}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-text-subtle">
                              <span>
                                {!isEn && doc.updated_at_jalali
                                  ? doc.updated_at_jalali
                                  : doc.updated_at
                                  ? new Date(doc.updated_at).toLocaleDateString(isEn ? 'en-US' : 'fa-IR')
                                  : ''}
                              </span>
                              {doc.payload_bytes ? <span>• {formatSize(doc.payload_bytes)}</span> : null}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteDoc(doc.id)}
                            disabled={deletingId === doc.id}
                            title={isEn ? 'Delete from server' : 'حذف از سرور'}
                            aria-label={isEn ? 'Delete from server' : 'حذف از سرور'}
                            className="rounded-lg p-1.5 text-text-muted hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            {deletingId === doc.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* فوتر خروج */}
              <div className="px-6 py-3.5 border-t border-border bg-surface-inset/70 flex items-center justify-end">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Sign Out' : 'خروج از حساب'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </>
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

            <div className="rounded-xl border border-border bg-surface-inset/80 p-3 space-y-1.5 text-[11px] leading-relaxed text-text-muted">
              <div className="flex items-start gap-2">
                <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'All developer tools still process 100% locally in your browser.'
                    : 'پردازش تمام ابزارها همچنان ۱۰۰٪ در مرورگر شما انجام می‌شود.'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Cloud className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Only needed to sync pinned favorite tools and manage your saved cloud documents.'
                    : 'فقط برای همگام‌سازی ابزارهای نشان‌شده و مدیریت اسناد ابری شما.'}
                </span>
              </div>
            </div>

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
