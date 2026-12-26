import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight, Github } from 'lucide-react';
import { categories as fallbackCategories } from '@/content/categories';
import { BLOG_BASE_PATH, categoryPath, site } from '@/lib/site';
import type { Category, SiteSocialLinks } from '@/lib/types';

function TelegramIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill="#229ED9" />
            <path
                d="M17.2 7.2L6.3 11.4c-.74.3-.73.72-.13.9l2.8.87 6.48-4.08c.31-.19.59-.09.36.12l-5.25 4.74-.2 2.9c.29 0 .42-.13.58-.29l1.4-1.36 2.9 2.14c.53.29.92.14 1.05-.5l1.9-8.95c.19-.78-.3-1.13-.99-.69Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

function BaleIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
                d="M12 2C6.48 2 2 6.24 2 11.47c0 2.13.75 4.09 2.01 5.66L3.1 21.3c-.1.44.3.82.74.7l4.26-1.18A10.36 10.36 0 0 0 12 21c5.52 0 10-4.24 10-9.53C22 6.24 17.52 2 12 2Z"
                fill="#00B589"
            />
            <path
                d="M16.65 8.55a1.1 1.1 0 0 0-1.55.05l-4.27 4.46-1.93-1.92a1.1 1.1 0 1 0-1.56 1.56l2.74 2.72c.44.43 1.14.42 1.57-.02l5.05-5.28a1.1 1.1 0 0 0-.05-1.57Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

function RubikaIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <defs>
                <linearGradient id="zc-rubika-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#06B6D4" />
                    <stop offset="50%" stopColor="#7C3AED" />
                    <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
            </defs>
            <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#zc-rubika-grad)" />
            <path
                d="M9.6 7.4c-.7-.4-1.6.1-1.6.93v7.34c0 .83.9 1.33 1.6.93l6.45-3.67c.72-.41.72-1.45 0-1.86L9.6 7.4Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

function SpotifyIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill="#1DB954" />
            <path
                d="M7.2 9.55c3.1-.92 6.8-.72 9.65.94M8.1 12.65c2.55-.75 5.5-.55 7.8.82M8.9 15.6c2.02-.56 4.35-.4 6.15.68"
                stroke="#FFFFFF"
                strokeWidth="1.65"
                strokeLinecap="round"
            />
        </svg>
    );
}

function CastboxIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="6" fill="#F55B23" />
            <path
                d="M7 11v2M9.5 8.5v7M12 7v10M14.5 9.5v5M17 11v2"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
        </svg>
    );
}

function ShenotoIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill="#E11D48" />
            <path
                d="M6.8 13.5v-1.2a5.2 5.2 0 0 1 10.4 0v1.2"
                stroke="#FFFFFF"
                strokeWidth="1.7"
                strokeLinecap="round"
            />
            <rect x="6" y="12.5" width="2.8" height="4.6" rx="1.2" fill="#FFFFFF" />
            <rect x="15.2" y="12.5" width="2.8" height="4.6" rx="1.2" fill="#FFFFFF" />
        </svg>
    );
}

function PocketCastsIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill="#F43E37" />
            <path
                d="M12 18.2A6.2 6.2 0 1 1 18.2 12"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
            />
            <path
                d="M12 15.1A3.1 3.1 0 1 1 15.1 12"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
            />
        </svg>
    );
}

const PODCAST_CHANNELS = [
    {
        key: 'castbox',
        label: 'کست‌باکس',
        url: 'https://castbox.fm/channel/id7545485',
        icon: CastboxIcon,
    },
    {
        key: 'spotify',
        label: 'اسپاتیفای',
        url: 'https://open.spotify.com/show/1wPbsEzqu1iGbF1DTWil48?si=Cu-X05f1SF2ylibAmgw6qQ',
        icon: SpotifyIcon,
    },
    {
        key: 'shenoto',
        label: 'شنوتو',
        url: 'https://shenoto.com/channel/podcast/%D8%B1%D8%A7%D8%AF%DB%8C%D9%88-%D8%B2%D8%A8%D8%B1%D8%A7%DA%A9%D8%AF-%7C-%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D9%87%E2%80%8C%D9%86%D9%88%DB%8C%D8%B3%DB%8C-%D8%A7%D9%85%D9%86%DB%8C%D8%AA-%D9%88-%D8%A7%D8%A8%D8%B2%D8%A7%D8%B1%D9%87%D8%A7%DB%8C-%D9%88%D8%A8-feed',
        icon: ShenotoIcon,
    },
    {
        key: 'pocketcasts',
        label: 'پاکت‌کستس',
        url: 'https://pca.st/cwi4ojhu',
        icon: PocketCastsIcon,
    },
] as const;

export default function SiteFooter({ logoUrl, socialLinks, categories }: { logoUrl?: string; socialLinks?: SiteSocialLinks; categories?: Category[] }) {
    const activeCategories = categories && categories.length > 0 ? categories : fallbackCategories;
    const socials = [
        { key: 'telegram', label: 'تلگرام', url: socialLinks?.telegram, icon: TelegramIcon },
        { key: 'bale', label: 'بله', url: socialLinks?.bale, icon: BaleIcon },
        { key: 'rubika', label: 'روبیکا', url: socialLinks?.rubika, icon: RubikaIcon },
        { key: 'github', label: 'گیت‌هاب', url: socialLinks?.github, icon: Github },
    ].filter((s): s is { key: string; label: string; url: string; icon: typeof TelegramIcon } => Boolean(s.url));

    return <footer className="zc-site-footer" id="site-footer">
        <div className="zc-container zc-footer-main">
            <div className="zc-footer-about">
                <Link href="/" className="zc-footer-brand" dir="ltr">
                    {logoUrl ? (
                        <img src={logoUrl} alt={site.name} className="zc-brand-logo-img" />
                    ) : (
                        <>
                            <img
                                src={`${BLOG_BASE_PATH}/logo-light.png`}
                                alt="ZebraCode"
                                width={128}
                                height={44}
                                className="zc-brand-logo-img zc-brand-logo-light"
                            />
                            <img
                                src={`${BLOG_BASE_PATH}/logo-dark.png`}
                                alt="ZebraCode"
                                width={128}
                                height={44}
                                className="zc-brand-logo-img zc-brand-logo-dark"
                            />
                        </>
                    )}
                </Link>
                <p>یادداشت‌های روشن و کاربردی برای ساختن نرم‌افزار بهتر؛ از یک مسئله واقعی تا راه‌حلی که بتوانی همان امروز امتحانش کنی.</p>
                {socials.length > 0 && (
                    <div className="zc-social-links" aria-label="شبکه‌های اجتماعی">
                        {socials.map((s) => {
                            const Icon = s.icon;
                            return (
                                <a
                                    key={s.key}
                                    href={s.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`zc-social-pill zc-social-${s.key}`}
                                >
                                    <Icon size={17} className="zc-social-icon shrink-0" aria-hidden="true" />
                                    <span>{s.label}</span>
                                    <ArrowUpRight size={13} className="zc-social-ext shrink-0" aria-hidden="true" />
                                </a>
                            );
                        })}
                    </div>
                )}
                <div className="zc-podcast-channels">
                    <span className="zc-podcast-channels-label">رادیو زبراکد (پادکست)</span>
                    <div className="zc-social-links" aria-label="کانال‌های پادکست رادیو زبراکد">
                        {PODCAST_CHANNELS.map((ch) => {
                            const Icon = ch.icon;
                            return (
                                <a
                                    key={ch.key}
                                    href={ch.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`zc-social-pill zc-social-${ch.key}`}
                                >
                                    <Icon size={17} className="zc-social-icon shrink-0" aria-hidden="true" />
                                    <span>{ch.label}</span>
                                    <ArrowUpRight size={13} className="zc-social-ext shrink-0" aria-hidden="true" />
                                </a>
                            );
                        })}
                    </div>
                </div>
            </div>
            <nav className="zc-footer-links" aria-label="پیوندهای پایین صفحه">
                <strong>دسترسی سریع</strong>
                <Link href="/">صفحه اصلی</Link>
                <Link href="/#articles">همه مقاله‌ها</Link>
                <a href={site.toolsUrl}>مجموعه ابزارها <ArrowUpLeft size={14} aria-hidden="true" /></a>
                <a href={site.kitUrl}>ابزارهای عمومی <ArrowUpLeft size={14} aria-hidden="true" /></a>
            </nav>
            <nav className="zc-footer-links" aria-label="دسته‌بندی مقاله‌ها">
                <strong>دسته‌بندی‌ها</strong>
                {activeCategories.map((category) => <Link key={category.slug} href={categoryPath(category.slug)}>{category.name}</Link>)}
            </nav>
            <div className="zc-footer-newsletter">
                <strong>همراه وبلاگ بمان</strong>
                <p>مطالب تازه را با همان ریتم آرام و کاربردی دنبال کن.</p>
                <span className="zc-coming-soon">عضویت ایمیلی به‌زودی</span>
            </div>
        </div>
        <div className="zc-container zc-footer-bottom"><span>ساخته‌شده با دقت، برای ذهن‌های سازنده.</span><span dir="ltr">© ZebraCode Blog</span></div>
    </footer>;
}
