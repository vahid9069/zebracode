import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight, Github, MessageCircle, Radio, Send } from 'lucide-react';
import { categories } from '@/content/categories';
import { BLOG_BASE_PATH, site } from '@/lib/site';
import type { SiteSocialLinks } from '@/lib/types';

export default function SiteFooter({ logoUrl, socialLinks }: { logoUrl?: string; socialLinks?: SiteSocialLinks }) {
    const socials = [
        { key: 'telegram', label: 'تلگرام', url: socialLinks?.telegram, icon: Send },
        { key: 'bale', label: 'بله', url: socialLinks?.bale, icon: MessageCircle },
        { key: 'rubika', label: 'روبیکا', url: socialLinks?.rubika, icon: Radio },
        { key: 'github', label: 'گیت‌هاب', url: socialLinks?.github, icon: Github },
    ].filter((s): s is { key: string; label: string; url: string; icon: typeof Send } => Boolean(s.url));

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
                                width={150}
                                height={23}
                                className="zc-brand-logo-img zc-brand-logo-light"
                            />
                            <img
                                src={`${BLOG_BASE_PATH}/logo-dark.png`}
                                alt="ZebraCode"
                                width={150}
                                height={23}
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
                                    <Icon size={15} className="zc-social-icon shrink-0" aria-hidden="true" />
                                    <span>{s.label}</span>
                                    <ArrowUpRight size={13} className="zc-social-ext shrink-0" aria-hidden="true" />
                                </a>
                            );
                        })}
                    </div>
                )}
            </div>
            <nav className="zc-footer-links" aria-label="پیوندهای پایین صفحه">
                <strong>دسترسی سریع</strong>
                <Link href="/">صفحه اصلی</Link>
                <Link href="/#articles">همه مقاله‌ها</Link>
                <Link href="/#topics">موضوعات وبلاگ</Link>
                <a href={site.toolsUrl}>مجموعه ابزارها <ArrowUpLeft size={14} aria-hidden="true" /></a>
                <a href={site.kitUrl}>ابزارهای عمومی <ArrowUpLeft size={14} aria-hidden="true" /></a>
            </nav>
            <nav className="zc-footer-links" aria-label="دسته‌بندی مقاله‌ها">
                <strong>دسته‌بندی‌ها</strong>
                {categories.map((category) => <Link key={category.slug} href={`/category/${category.slug}/`}>{category.name}</Link>)}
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
