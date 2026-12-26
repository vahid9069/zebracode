import { Suspense } from 'react';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import QueryRobotsGuard from '@/components/QueryRobotsGuard';
import { getCategories, getPostSummaries, getSiteBranding } from '@/lib/repository';
import { NOINDEX_QUERY_INLINE_SCRIPT } from '@/lib/seo';
import { absoluteUrl, BLOG_BASE_PATH, site, slugsMatch } from '@/lib/site';
import './globals.css';

// Reuse the project's existing local Persian font; Next bundles it into this app's own assets.
const persian = localFont({ src: '../../../public/fonts/IRANSansWeb.woff2', variable: '--font-persian', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
    const branding = await getSiteBranding();
    return {
        metadataBase: new URL(site.url),
        title: { default: site.name, template: '%s | وبلاگ زبراکد' },
        description: site.description,
        alternates: {
            canonical: absoluteUrl('/'),
            types: {
                'application/rss+xml': [
                    {
                        url: absoluteUrl('/podcast.xml'),
                        title: 'رادیو زبراکد | برنامه‌نویسی، امنیت و ابزارهای وب',
                    },
                ],
            },
        },
        robots: { index: site.indexable, follow: true },
        openGraph: { type: 'website', siteName: site.name, locale: 'fa_IR', url: absoluteUrl('/'), title: site.name, description: site.description },
        twitter: { card: 'summary', title: site.name, description: site.description },
        icons: branding.faviconUrl
            ? {
                icon: branding.faviconUrl,
                shortcut: branding.faviconUrl,
                apple: branding.faviconUrl,
            }
            : {
                icon: [
                    { url: `${BLOG_BASE_PATH}/favicon.ico` },
                    { url: `${BLOG_BASE_PATH}/icon.png`, type: 'image/png' },
                ],
                shortcut: `${BLOG_BASE_PATH}/favicon.ico`,
                apple: `${BLOG_BASE_PATH}/apple-touch-icon.png`,
            },
    };
}

const initializeTheme = `(function(){try{var p=localStorage.getItem('zebracode-blog-theme');document.documentElement.dataset.theme=(p==='dark'||(!p&&matchMedia('(prefers-color-scheme: dark)').matches))?'dark':'light'}catch(e){}})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const [branding, summaries, rawCategories] = await Promise.all([getSiteBranding(), getPostSummaries(), getCategories()]);
    const savedPostsIndex = summaries.map((p) => ({ slug: p.slug, title: p.title }));
    const categoriesWithCounts = rawCategories.map((cat) => ({
        ...cat,
        count: summaries.filter((post) => slugsMatch(post.category, cat.slug)).length,
    }));
    return <html lang="fa" dir="rtl" suppressHydrationWarning className={persian.variable}>
        <head>
            <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
            <script dangerouslySetInnerHTML={{ __html: NOINDEX_QUERY_INLINE_SCRIPT }} />
        </head>
        <body>
            <Suspense fallback={null}>
                <QueryRobotsGuard />
            </Suspense>
            <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
            <SiteHeader logoUrl={branding.logoUrl} savedPostsIndex={savedPostsIndex} categories={categoriesWithCounts} />
            <main id="main-content" tabIndex={-1}>{children}</main>
            <SiteFooter logoUrl={branding.logoUrl} socialLinks={branding.socialLinks} categories={categoriesWithCounts} />
        </body>
    </html>;
}
