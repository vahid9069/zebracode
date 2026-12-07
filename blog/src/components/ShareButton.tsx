'use client';

import { useEffect, useRef, useState } from 'react';
import {
    Check,
    Copy,
    MessageCircle,
    MessageSquare,
    Send,
    Share2,
} from 'lucide-react';

interface ShareButtonProps {
    title: string;
    url?: string;
    compact?: boolean;
}

export default function ShareButton({ title, url, compact = false }: ShareButtonProps) {
    const [copied, setCopied] = useState(false);
    const [showShareMenu, setShowShareMenu] = useState(false);
    const [currentUrl, setCurrentUrl] = useState(url ?? '');
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (url) {
            setCurrentUrl(url);
        } else if (typeof window !== 'undefined') {
            setCurrentUrl(window.location.href);
        }
    }, [url]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowShareMenu(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowShareMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const resolvedUrl = currentUrl || (typeof window !== 'undefined' ? window.location.href : '');

    const copyLink = async () => {
        if (!resolvedUrl) return;
        try {
            await navigator.clipboard.writeText(resolvedUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
        } catch {
            // fallback
        }
    };

    const handleShare = async () => {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                await navigator.share({
                    title,
                    text: `${title}\nدر وبلاگ زبراکد بخوانید:`,
                    url: resolvedUrl,
                });
                return;
            } catch (err: unknown) {
                if ((err as Error)?.name === 'AbortError') {
                    return;
                }
            }
        }
        setShowShareMenu((prev) => !prev);
    };

    const encodedUrl = encodeURIComponent(resolvedUrl);
    const encodedTitle = encodeURIComponent(title);
    const smsBody = encodeURIComponent(`${title}\n${resolvedUrl}`);

    return (
        <div className="article-share-container" ref={menuRef}>
            <button
                type="button"
                onClick={handleShare}
                className={`article-share-btn${compact ? ' compact' : ''}${showShareMenu ? ' active' : ''}`}
                aria-label="اشتراک‌گذاری مقاله در شبکه‌های اجتماعی یا پیامک"
                aria-expanded={showShareMenu}
                title="اشتراک‌گذاری"
            >
                <Share2 size={14} aria-hidden="true" />
                {!compact && <span>اشتراک‌گذاری</span>}
            </button>

            {showShareMenu && (
                <div className="article-share-menu" role="menu">
                    <a
                        href={`sms:?body=${smsBody}`}
                        className="article-share-item"
                        role="menuitem"
                        onClick={() => setShowShareMenu(false)}
                    >
                        <MessageSquare size={16} aria-hidden="true" />
                        <span>پیامک (SMS)</span>
                    </a>
                    <a
                        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="article-share-item"
                        role="menuitem"
                        onClick={() => setShowShareMenu(false)}
                    >
                        <Send size={16} aria-hidden="true" />
                        <span>تلگرام (Telegram)</span>
                    </a>
                    <a
                        href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="article-share-item"
                        role="menuitem"
                        onClick={() => setShowShareMenu(false)}
                    >
                        <MessageCircle size={16} aria-hidden="true" />
                        <span>واتس‌اپ (WhatsApp)</span>
                    </a>
                    <a
                        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="article-share-item"
                        role="menuitem"
                        onClick={() => setShowShareMenu(false)}
                    >
                        <span style={{ fontSize: 14, fontWeight: 700, width: 16, textAlign: 'center', display: 'inline-block' }}>𝕏</span>
                        <span>توییتر / X</span>
                    </a>
                    <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="article-share-item"
                        role="menuitem"
                        onClick={() => setShowShareMenu(false)}
                    >
                        <span style={{ fontSize: 12, fontWeight: 700, width: 16, textAlign: 'center', display: 'inline-block' }}>in</span>
                        <span>لینکدین (LinkedIn)</span>
                    </a>
                    <button
                        type="button"
                        onClick={() => {
                            copyLink();
                            setShowShareMenu(false);
                        }}
                        className="article-share-item"
                        role="menuitem"
                    >
                        {copied ? (
                            <Check size={16} className="text-emerald-500" aria-hidden="true" />
                        ) : (
                            <Copy size={16} aria-hidden="true" />
                        )}
                        <span>{copied ? 'پیوند کپی شد ✓' : 'کپی آدرس صفحه'}</span>
                    </button>
                </div>
            )}
        </div>
    );
}
