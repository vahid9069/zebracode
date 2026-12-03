'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, X } from 'lucide-react';
import { formatNumber, postPath } from '@/lib/site';

interface SavedPostIndexItem {
    slug: string;
    title: string;
}

interface SavedPostsButtonProps {
    posts: SavedPostIndexItem[];
}

function readSavedSlugs(): string[] {
    try {
        const raw = JSON.parse(localStorage.getItem('zc_saved_posts') || '[]') as unknown;
        return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
    } catch {
        return [];
    }
}

export default function SavedPostsButton({ posts }: SavedPostsButtonProps) {
    const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const sync = () => setSavedSlugs(readSavedSlugs());
        sync();

        const handleStorage = (e: StorageEvent) => {
            if (!e.key || e.key === 'zc_saved_posts') {
                sync();
            }
        };

        window.addEventListener('zc-saved-posts-changed', sync);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('zc-saved-posts-changed', sync);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const savedPosts = useMemo(() => {
        const bySlug = new Map(posts.map((p) => [p.slug, p]));
        return savedSlugs
            .map((slug) => bySlug.get(slug))
            .filter((item): item is SavedPostIndexItem => Boolean(item));
    }, [posts, savedSlugs]);

    const removeSaved = (slug: string) => {
        try {
            const next = readSavedSlugs().filter((item) => item !== slug);
            localStorage.setItem('zc_saved_posts', JSON.stringify(next));
            setSavedSlugs(next);
            window.dispatchEvent(new Event('zc-saved-posts-changed'));
        } catch {}
    };

    return (
        <div className="zc-saved-container" ref={containerRef}>
            <button
                type="button"
                className="zc-saved-toggle"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={`مقالات ذخیره‌شده (${formatNumber(savedPosts.length)})`}
                aria-expanded={open}
                aria-haspopup="menu"
                title="مقالات ذخیره‌شده"
            >
                <Bookmark size={17} aria-hidden="true" />
                {savedPosts.length > 0 && (
                    <span className="zc-saved-badge">{formatNumber(savedPosts.length)}</span>
                )}
            </button>

            {open && (
                <div className="zc-saved-menu" role="menu" aria-label="فهرست مقالات ذخیره‌شده">
                    <div className="zc-saved-menu-header">
                        <span>مقالات ذخیره‌شده</span>
                        {savedPosts.length > 0 && (
                            <span className="zc-saved-menu-count">{formatNumber(savedPosts.length)}</span>
                        )}
                    </div>

                    {savedPosts.length > 0 ? (
                        <ul className="zc-saved-list">
                            {savedPosts.map((item) => (
                                <li key={item.slug} className="zc-saved-item">
                                    <Link
                                        href={postPath(item.slug)}
                                        role="menuitem"
                                        className="zc-saved-link"
                                        onClick={() => setOpen(false)}
                                    >
                                        {item.title}
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => removeSaved(item.slug)}
                                        className="zc-saved-remove"
                                        aria-label={`حذف «${item.title}» از ذخیره‌شده‌ها`}
                                        title="حذف از ذخیره‌شده‌ها"
                                    >
                                        <X size={14} aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="zc-saved-empty">هنوز مقاله‌ای ذخیره نکرده‌اید.</p>
                    )}
                </div>
            )}
        </div>
    );
}
