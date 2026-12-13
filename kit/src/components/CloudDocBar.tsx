'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Cloud, CloudOff, FolderOpen, Save, Trash2, Check, Loader2 } from 'lucide-react';

interface CloudDocItem<T> {
  id: number;
  title: string;
  payload: T;
  updated_at: string;
  updated_at_jalali?: string | null;
}

interface CloudDocBarProps<T> {
  toolSlug: string;
  locale?: 'fa' | 'en';
  defaultTitle: string;
  getPayload: () => T;
  onLoadPayload: (payload: T) => void;
}

const API_BASE = (process.env.NEXT_PUBLIC_CORE_API_URL || 'https://api.zebracode.ir/core/api/v1').replace(/\/+$/, '');
const TOKEN_KEY = 'zebracode_auth_token';

export function CloudDocBar<T extends Record<string, any>>({
  toolSlug,
  locale = 'fa',
  defaultTitle,
  getPayload,
  onLoadPayload,
}: CloudDocBarProps<T>) {
  const isEn = locale === 'en';
  const [token, setToken] = useState<string | null>(null);
  const [docs, setDocs] = useState<CloudDocItem<T>[]>([]);
  const [activeDocId, setActiveDocId] = useState<number | null>(null);
  const [docTitle, setDocTitle] = useState(defaultTitle);
  const [showList, setShowList] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [error, setError] = useState('');

  const syncAuth = useCallback(() => {
    try {
      setToken(localStorage.getItem(TOKEN_KEY));
    } catch {
      setToken(null);
    }
  }, []);

  useEffect(() => {
    syncAuth();
    window.addEventListener('zebracode-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('zebracode-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [syncAuth]);

  const fetchDocs = useCallback(async () => {
    if (!token) {
      setDocs([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/documents?site=kit&tool_slug=${encodeURIComponent(toolSlug)}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = await res.json();
      setDocs(Array.isArray(data.documents) ? data.documents : []);
    } catch {
      // ignore network error silently
    }
  }, [token, toolSlug]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    setError('');
    try {
      const payload = getPayload();
      const title = docTitle.trim() || defaultTitle;
      const url = activeDocId ? `${API_BASE}/documents/${activeDocId}` : `${API_BASE}/documents`;
      const method = activeDocId ? 'PUT' : 'POST';
      const body = activeDocId
        ? { title, payload }
        : { site: 'kit', tool_slug: toolSlug, title, payload };

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Save failed');

      if (data.document?.id) setActiveDocId(data.document.id);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
      await fetchDocs();
    } catch (err: any) {
      setError(err?.message || (isEn ? 'Could not save to cloud.' : 'ذخیره ابری انجام نشد.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/documents/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (res.ok) {
        if (activeDocId === id) setActiveDocId(null);
        setDocs((prev) => prev.filter((d) => d.id !== id));
      }
    } catch {
      // ignore
    }
  };

  if (!token) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 print:hidden">
        <span className="inline-flex items-center gap-1.5">
          <CloudOff className="w-4 h-4 text-slate-400" />
          {isEn
            ? 'Changes are saved locally in your browser. Sign in from the top bar to sync to cloud.'
            : 'تغییرات به‌صورت محلی در مرورگر شما ذخیره می‌شود. برای ذخیره ابری بین دستگاه‌ها، از بالای صفحه وارد شوید.'}
        </span>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/60 space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-48">
          <Cloud className="w-4 h-4 text-blue-600 shrink-0" />
          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder={defaultTitle}
            className="flex-1 min-w-36 max-w-xs px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 text-xs font-bold"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : savedToast ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>
              {savedToast
                ? (isEn ? 'Saved!' : 'ذخیره شد!')
                : activeDocId
                ? (isEn ? 'Update Cloud Save' : 'بروزرسانی ذخیره ابری')
                : (isEn ? 'Save to Cloud' : 'ذخیره ابری')}
            </span>
          </button>
          {activeDocId && (
            <button
              type="button"
              onClick={() => { setActiveDocId(null); setDocTitle(defaultTitle); }}
              className="text-[11px] font-bold text-slate-500 hover:text-blue-600"
            >
              {isEn ? '+ Save as New' : '+ ذخیره به عنوان سند جدید'}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowList((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
        >
          <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
          <span>{isEn ? `Saved (${docs.length})` : `ذخیره‌شده‌ها (${docs.length})`}</span>
        </button>
      </div>

      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

      {showList && (
        <div className="space-y-1.5 pt-2 border-t border-blue-200/70 dark:border-blue-900/60">
          {docs.length === 0 ? (
            <p className="text-xs text-slate-500">{isEn ? 'No saved documents yet for this tool.' : 'هنوز سندی برای این ابزار ذخیره نکرده‌اید.'}</p>
          ) : (
            docs.map((d) => (
              <div
                key={d.id}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                  activeDocId === d.id
                    ? 'bg-blue-100/70 dark:bg-blue-900/40 border-blue-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onLoadPayload(d.payload);
                    setActiveDocId(d.id);
                    setDocTitle(d.title);
                    setShowList(false);
                  }}
                  className="text-right flex-1 min-w-0"
                >
                  <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{d.title}</div>
                  <div className="text-[10px] text-slate-400 font-mono" dir="ltr">
                    {isEn ? new Date(d.updated_at).toLocaleString('en-US') : (d.updated_at_jalali || d.updated_at)}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(d.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 shrink-0"
                  title={isEn ? 'Delete' : 'حذف'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
