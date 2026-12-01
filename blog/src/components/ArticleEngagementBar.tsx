'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Check, Eye, Heart, Link2, MessageSquare, Share2 } from 'lucide-react';
import { formatNumber } from '@/lib/site';

interface ArticleEngagementBarProps {
    slug: string;
    title: string;
    url: string;
    initialViews?: number;
    initialLikes?: number;
    commentCount?: number;
    apiBaseUrl?: string;
}

export default function ArticleEngagementBar({
    slug,
    title,
    url,
    initialViews = 0,
    initialLikes = 0,
    commentCount = 0,
    apiBaseUrl,
}: ArticleEngagementBarProps) {
    const [views, setViews] = useState(initialViews);
    const [likes, setLikes] = useState(initialLikes);
    const [liked, setLiked] = useState(false);
    const [saved, setSaved] = useState(false);
    const [copied, setCopied] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);

    useEffect(() => {
        try {
            const likedSet = JSON.parse(localStorage.getItem('zc_liked_posts') || '[]') as string[];
            setLiked(Array.isArray(likedSet) && likedSet.includes(slug));
            const savedSet = JSON.parse(localStorage.getItem('zc_saved_posts') || '[]') as string[];
            setSaved(Array.isArray(savedSet) && savedSet.includes(slug));
        } catch {}
    }, [slug]);

    useEffect(() => {
        if (!apiBaseUrl || !slug) return;
        const controller = new AbortController();
        fetch(`${apiBaseUrl.replace(/\/$/, '')}/engagement`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'view', slug }),
            signal: controller.signal,
        })
            .then((r) => (r.ok ? r.json() : null))
            .then((data: { success?: boolean; views?: number; likes?: number } | null) => {
                if (data?.success) {
                    if (typeof data.views === 'number') setViews(data.views);
                    if (typeof data.likes === 'number') setLikes(data.likes);
                }
            })
            .catch(() => {});
        return () => controller.abort();
    }, [apiBaseUrl, slug]);

    const handleLike = async () => {
        if (liked) return;
        setLiked(true);
        setLikes((v) => v + 1);
        try {
            const existing = JSON.parse(localStorage.getItem('zc_liked_posts') || '[]') as string[];
            const next = Array.isArray(existing) ? Array.from(new Set([...existing, slug])) : [slug];
            localStorage.setItem('zc_liked_posts', JSON.stringify(next));
        } catch {}

        if (apiBaseUrl) {
            try {
                const res = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/engagement`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'like_post', slug }),
                });
                const data = (await res.json()) as { success?: boolean; likes?: number };
                if (data?.success && typeof data.likes === 'number') {
                    setLikes(data.likes);
                }
            } catch {}
        }
    };

    const handleBookmark = () => {
        const nextSaved = !saved;
        setSaved(nextSaved);
        try {
            const existing = JSON.parse(localStorage.getItem('zc_saved_posts') || '[]') as string[];
            const arr = Array.isArray(existing) ? existing : [];
            const next = nextSaved ? Array.from(new Set([...arr, slug])) : arr.filter((s) => s !== slug);
            localStorage.setItem('zc_saved_posts', JSON.stringify(next));
        } catch {}
    };

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    return (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={handleLike}
                    aria-pressed={liked}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold transition ${
                        liked
                            ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-rose-300 hover:text-rose-600'
                    }`}
                >
                    <Heart size={14} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
                    <span>{formatNumber(likes)}</span>
                </button>

                <button
                    type="button"
                    onClick={handleBookmark}
                    aria-pressed={saved}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition ${
                        saved
                            ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]'
                    }`}
                >
                    <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                    <span>{saved ? 'ذخیره‌شده' : 'ذخیره'}</span>
                </button>

                <a
                    href="#comments-heading"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-medium text-[var(--ink)] transition hover:border-[var(--brand)]"
                >
                    <MessageSquare size={14} aria-hidden="true" />
                    <span>دیدگاه ({formatNumber(commentCount)})</span>
                </a>

                <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[var(--muted)]" title="تعداد بازدید">
                    <Eye size={14} aria-hidden="true" />
                    <span>{formatNumber(views)} بازدید</span>
                </span>
            </div>

            <div className="relative flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-medium text-[var(--ink)] transition hover:border-[var(--brand)]"
                >
                    {copied ? <Check size={14} className="text-emerald-600" aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
                    <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setShareOpen((v) => !v)}
                    aria-expanded={shareOpen}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-medium text-[var(--ink)] transition hover:border-[var(--brand)]"
                >
                    <Share2 size={14} aria-hidden="true" />
                    <span>اشتراک</span>
                </button>

                {shareOpen && (
                    <div className="absolute left-0 top-full z-20 mt-1.5 flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2 shadow-lg">
                        <a
                            href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-[var(--soft)] px-2.5 py-1 font-medium text-[var(--ink)] hover:text-[var(--brand)]"
                        >
                            تلگرام
                        </a>
                        <a
                            href={`https://wa.me/?text=${encodeURIComponent(title + ' ' + url)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-[var(--soft)] px-2.5 py-1 font-medium text-[var(--ink)] hover:text-[var(--brand)]"
                        >
                            واتساپ
                        </a>
                        <a
                            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-[var(--soft)] px-2.5 py-1 font-medium text-[var(--ink)] hover:text-[var(--brand)]"
                        >
                            لینکدین
                        </a>
                        <a
                            href={`https://x.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-[var(--soft)] px-2.5 py-1 font-medium text-[var(--ink)] hover:text-[var(--brand)]"
                        >
                            X
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}
