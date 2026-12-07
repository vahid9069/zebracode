'use client';

import { useEffect, useState } from 'react';
import {
    Bookmark,
    Heart,
    MessageSquare,
    Pause,
    Play,
} from 'lucide-react';
import { formatNumber } from '@/lib/site';
import { formatSeconds, useArticleAudio } from '@/components/ArticleAudioContext';
import { useArticleEngagement } from '@/components/ArticleEngagementContext';
import ShareButton from '@/components/ShareButton';

interface ArticleReadingBarProps {
    title?: string;
    url?: string;
}

export default function ArticleReadingBar({ title = '', url }: ArticleReadingBarProps) {
    const [progress, setProgress] = useState(0);
    const [isScrolled, setIsScrolled] = useState(false);

    const { hasAudio, playing, currentTime, togglePlay } = useArticleAudio();
    const {
        likes,
        liked,
        saved,
        commentCount,
        handleLike,
        handleBookmark,
    } = useArticleEngagement();

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 360);

            const articleEl = document.querySelector('article');
            if (!articleEl) {
                const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
                if (totalScroll > 0) {
                    setProgress(Math.min(100, Math.max(0, (window.scrollY / totalScroll) * 100)));
                }
                return;
            }

            const rect = articleEl.getBoundingClientRect();
            const articleTop = rect.top + window.scrollY;
            const articleBottom = rect.bottom + window.scrollY;
            const totalScroll = articleBottom - window.innerHeight - articleTop;

            if (totalScroll <= 0) {
                setProgress(rect.top <= 0 ? 100 : 0);
                return;
            }

            const currentProgress = ((window.scrollY - articleTop) / totalScroll) * 100;
            setProgress(Math.min(100, Math.max(0, currentProgress)));
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleScroll);
        };
    }, []);

    return (
        <aside className="article-reading-bar" aria-label="نوار ابزار مطالعه">
            <div
                className="article-reading-progress"
                style={{ width: `${progress}%` }}
                role="progressbar"
                aria-label={title ? `پیشرفت مطالعه: ${title}` : 'پیشرفت مطالعه'}
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
            />
            {isScrolled && (
                <div className="article-reading-bar-shell">
                    <div className="article-reading-bar-inner">
                        <span className="article-reading-title" title={title}>{title}</span>
                        <div className="article-reading-actions">
                            {hasAudio && (
                                <button
                                    type="button"
                                    onClick={togglePlay}
                                    className={`article-reading-audio-btn${playing ? ' playing' : ''}`}
                                    aria-label={playing ? 'توقف پخش صوت' : 'پخش صوت مقاله'}
                                >
                                    {playing ? (
                                        <Pause size={13} aria-hidden="true" />
                                    ) : (
                                        <Play size={13} fill="currentColor" aria-hidden="true" />
                                    )}
                                    {playing ? (
                                        <span className="article-reading-audio-time" dir="ltr">
                                            {formatSeconds(currentTime)}
                                        </span>
                                    ) : (
                                        <span>پخش صوت</span>
                                    )}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleLike}
                                aria-pressed={liked}
                                aria-label={liked ? `پسندیده شده (${formatNumber(likes)})` : `پسندیدن مقاله (${formatNumber(likes)})`}
                                title="پسندیدن مقاله"
                                className={`article-reading-action-btn${liked ? ' liked' : ''}`}
                            >
                                <Heart size={14} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
                                <span>{formatNumber(likes)}</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleBookmark}
                                aria-pressed={saved}
                                aria-label={saved ? 'حذف از ذخیره‌شده‌ها' : 'ذخیره مقاله'}
                                title={saved ? 'ذخیره‌شده' : 'ذخیره مقاله'}
                                className={`article-reading-action-btn icon-only${saved ? ' saved' : ''}`}
                            >
                                <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                            </button>

                            <a
                                href="#comments-heading"
                                aria-label={`دیدگاه‌ها (${formatNumber(commentCount)})`}
                                title="رفتن به بخش دیدگاه‌ها"
                                className="article-reading-action-btn"
                            >
                                <MessageSquare size={14} aria-hidden="true" />
                                <span>{formatNumber(commentCount)}</span>
                            </a>

                            <ShareButton title={title} url={url} compact />
                        </div>
                    </div>
                </div>
            )}
        </aside>
    );
}
