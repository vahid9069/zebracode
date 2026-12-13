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

export function OptionalAuthButton({ locale = 'fa' }: OptionalAuthButtonProps) {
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
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 text-xs font-bold border border-emerald-200 dark:border-emerald-800/80 transition-colors cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
            {initial}
          </span>
          <span className="hidden md:inline max-w-28 truncate">{user.name}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
        </button>

        {accountOpen && mounted && createPortal(
          <div
            dir={isEn ? 'ltr' : 'rtl'}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
            onClick={() => setAccountOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              {/* هدر پروفایل */}
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black truncate">{user.name}</h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        <Cloud className="w-3 h-3" />
                        {isEn ? 'Connected' : 'متصل'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate" dir="ltr">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAccountOpen(false)}
                  aria-label={isEn ? 'Close' : 'بستن'}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* کارت شفافیت حریم خصوصی */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{isEn ? 'Data & Privacy Transparency' : 'شفافیت کامل داده‌ها و حریم خصوصی'}</span>
                  </div>
                  <ul className="space-y-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    <li className="flex items-start gap-2">
                      <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-900 dark:text-white">
                          {isEn ? 'Never sent to server:' : 'هرگز به سرور ارسال نمی‌شود:'}
                        </strong>{' '}
                        {isEn
                          ? 'Tool inputs (JSON, code, passwords, images, PDFs, audio) run 100% locally in your browser.'
                          : 'ورودی ابزارها (کدها، JSON، رمزها، عکس، PDF و فایل صوتی) ۱۰۰٪ در مرورگر شما پردازش می‌شوند.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Cloud className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-900 dark:text-white">
                          {isEn ? 'Saved only when you click Save:' : 'ذخیره فقط با کلیک خودتان:'}
                        </strong>{' '}
                        {isEn
                          ? 'Only documents you explicitly save to cloud (Resume, Invoice, Notes, Schedule) and pinned favorites.'
                          : 'فقط اسنادی که دکمه «ذخیره ابری» را بزنید (رزومه، فاکتور، یادداشت، برنامه هفتگی) و لیست علاقه‌مندی‌ها.'}
                      </span>
                    </li>
                  </ul>
                </div>

                {/* لیست زنده اسناد ابری کاربر */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        {isEn ? 'Your Cloud Data' : 'داده‌های ذخیره شده روی سرور'}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                        {docs.length} / {MAX_DOCS}
                      </span>
                      <button
                        type="button"
                        onClick={fetchAccountDocs}
                        disabled={docsLoading}
                        title={isEn ? 'Refresh' : 'بروزرسانی'}
                        className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${docsLoading ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* نوار ظرفیت */}
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>

                  {docsLoading ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>{isEn ? 'Loading your cloud data...' : 'در حال بارگذاری داده‌های ابری...'}</span>
                    </div>
                  ) : docs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 py-5 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      {isEn
                        ? 'Nothing is stored on the server for your account yet.'
                        : 'هیچ سندی روی سرور برای حساب شما ذخیره نشده است.'}
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                      {docs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-44">
                                {doc.title}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                                {getToolLabel(doc.tool_slug)}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                {doc.site === 'kit' ? (isEn ? 'Kit' : 'عمومی') : (isEn ? 'Dev' : 'توسعه‌دهنده')}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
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
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            {deletingId === doc.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* فوتر خروج */}
              <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-end">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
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
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 transition-all cursor-pointer"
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
                {isEn ? 'Optional Cloud Account' : 'ورود اختیاری (حساب کاربری زبراکد)'}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isEn ? 'Close' : 'بستن'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'All tools still process 100% locally in your browser.'
                    : 'پردازش تمام ابزارها همچنان ۱۰۰٪ در مرورگر شما انجام می‌شود.'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Cloud className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Only needed if you want to save resumes, invoices, notes, or favorite tools across devices.'
                    : 'فقط برای ذخیره اختیاری رزومه، فاکتور، یادداشت و همگام‌سازی علاقه‌مندی‌ها بین دستگاه‌ها.'}
                </span>
              </div>
            </div>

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
