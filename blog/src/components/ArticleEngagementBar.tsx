'use client';

import { useState } from 'react';
import { Bookmark, Check, Eye, Heart, Link2, MessageSquare } from 'lucide-react';
import { formatNumber } from '@/lib/site';
import { useArticleEngagement } from '@/components/ArticleEngagementContext';
import ShareButton from '@/components/ShareButton';

interface ArticleEngagementBarProps {
    title: string;
    url: string;
}

export default function ArticleEngagementBar({ title, url }: ArticleEngagementBarProps) {
    const [copied, setCopied] = useState(false);
    const {
        views,
        likes,
        liked,
        saved,
        commentCount,
        handleLike,
        handleBookmark,
    } = useArticleEngagement();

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

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-medium text-[var(--ink)] transition hover:border-[var(--brand)]"
                >
                    {copied ? <Check size={14} className="text-emerald-600" aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
                    <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
                </button>

                <ShareButton title={title} url={url} />
            </div>
        </div>
    );
}
