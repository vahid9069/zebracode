import Link from 'next/link';
import { ArrowUpLeft, Search } from 'lucide-react';
import { BLOG_BASE_PATH, site } from '@/lib/site';
import ThemeToggle from '@/components/ThemeToggle';
import SavedPostsButton from '@/components/SavedPostsButton';
import CategoryNavDropdown from '@/components/CategoryNavDropdown';
import type { Category } from '@/lib/types';

interface SiteHeaderProps {
    logoUrl?: string;
    savedPostsIndex?: Array<{ slug: string; title: string }>;
    categories?: Category[];
}

export default function SiteHeader({ logoUrl, savedPostsIndex = [], categories = [] }: SiteHeaderProps) {
    return <header className="zc-site-header" id="site-header">
        <div className="zc-container zc-header-inner">
            <Link href="/" className="zc-brand" aria-label="زبراکد؛ صفحه اصلی وبلاگ">
                {logoUrl ? (
                    <img src={logoUrl} alt={site.name} className="zc-brand-logo-img" />
                ) : (
                    <>
                        <img
                            src={`${BLOG_BASE_PATH}/logo-light.png`}
                            alt="ZebraCode"
                            width={145}
                            height={50}
                            className="zc-brand-logo-img zc-brand-logo-light"
                        />
                        <img
                            src={`${BLOG_BASE_PATH}/logo-dark.png`}
                            alt="ZebraCode"
                            width={145}
                            height={50}
                            className="zc-brand-logo-img zc-brand-logo-dark"
                        />
                    </>
                )}
            </Link>
            <nav className="zc-main-nav" aria-label="ناوبری اصلی">
                <Link href="/" className="zc-nav-active" aria-current="page">خانه</Link>
                <CategoryNavDropdown categories={categories} />
                <a href={site.toolsUrl} target="_blank" rel="noopener noreferrer">ابزارهای توسعه دهنده <ArrowUpLeft size={14} aria-hidden="true" /></a>
                <a href={site.kitUrl} target="_blank" rel="noopener noreferrer">ابزارهای عمومی <ArrowUpLeft size={14} aria-hidden="true" /></a>
                <a href="#site-footer">تماس</a>
            </nav>
            <div className="zc-header-actions">
                <Link href="/#article-search" className="zc-header-search" aria-label="جست‌وجو در مقاله‌ها">
                    <Search size={16} aria-hidden="true" />
                    <span>جست‌وجوی مقاله</span>
                    <kbd dir="ltr">/</kbd>
                </Link>
                <SavedPostsButton posts={savedPostsIndex} />
                <ThemeToggle />
            </div>
        </div>
    </header>;
}
