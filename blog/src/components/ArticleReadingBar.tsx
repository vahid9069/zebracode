'use client';

import { useEffect, useState } from 'react';

interface ArticleReadingBarProps {
    title?: string;
}

export default function ArticleReadingBar({ title }: ArticleReadingBarProps) {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const handleScroll = () => {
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
        <div
            className="article-reading-bar"
            role="progressbar"
            aria-label={title ? `پیشرفت مطالعه: ${title}` : 'پیشرفت مطالعه'}
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
        >
            <div
                className="article-reading-progress"
                style={{ width: `${progress}%` }}
            />
        </div>
    );
}
