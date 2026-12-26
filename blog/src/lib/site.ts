const normalizeBasePath = (value: string | undefined): string => {
    if (value === undefined) return '/blog';
    const trimmed = value.trim().replace(/\/+$/, '');
    if (!trimmed || trimmed === '/') return '';
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

export const BLOG_BASE_PATH = normalizeBasePath(process.env.NEXT_PUBLIC_BLOG_BASE_PATH);
export const site = {
    name: 'وبلاگ زبراکد',
    description: 'راهنماهای کاربردی برنامه‌نویسی، ابزارهای توسعه و بهره‌وری؛ از مسئله تا راه‌حل، با مثال‌های قابل استفاده.',
    url: (process.env.NEXT_PUBLIC_BLOG_URL || 'https://zebracode.ir/blog').replace(/\/+$/, ''),
    toolsUrl: (process.env.NEXT_PUBLIC_TOOLS_URL || 'https://zebracode.ir').replace(/\/+$/, ''),
    kitUrl: (process.env.NEXT_PUBLIC_KIT_URL || 'https://kit.zebracode.ir').replace(/\/+$/, ''),
    googlePreferredSourceUrl: (
        process.env.NEXT_PUBLIC_GOOGLE_PREFERRED_SOURCE_URL ||
        'https://www.google.com/preferences/source?q=blog.zebracode.ir'
    ).trim(),
    indexable: process.env.NEXT_PUBLIC_BLOG_INDEXABLE === 'true',
};

export const CATEGORY_PAGE_SIZE = 9;

export const postPath = (slug: string) => `/${encodeURIComponent(slug)}/`;
export const categoryPath = (slug: string) => `/category/${encodeURIComponent(slug)}/`;
export const categoryPagePath = (slug: string, page: number) =>
    page <= 1 ? categoryPath(slug) : `/category/${encodeURIComponent(slug)}/page/${page}/`;
export const authorPath = (slug: string) => `/author/${encodeURIComponent(slug)}/`;

export function getAuthorSlug(author: { slug?: string; name: string }): string {
    const rawSlug = author.slug?.trim();
    const isUnsafeUsername = (val: string) => /^(admin|wp|user|root)([_\-].*)?$/i.test(val);
    if (rawSlug && !isUnsafeUsername(rawSlug)) {
        return rawSlug.toLowerCase().replace(/\s+/g, '-');
    }
    const name = author.name.trim();
    if (!name || name === 'تحریریه زبراکد' || isUnsafeUsername(name)) {
        return 'zebracode-editorial';
    }
    return name
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]+/gu, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'zebracode-editorial';
}

export function normalizeSlug(slug: string): string {
    const trimmed = slug.trim();
    try {
        return decodeURIComponent(trimmed);
    } catch {
        return trimmed;
    }
}

export function slugsMatch(a: string, b: string): boolean {
    if (a === b) return true;
    return normalizeSlug(a) === normalizeSlug(b);
}

export function findCategoryBySlug<T extends { slug: string }>(categories: T[], slug: string): T | undefined {
    return categories.find((item) => slugsMatch(item.slug, slug));
}

export function findAuthorBySlug<T extends { slug: string }>(authors: T[], slug: string): T | undefined {
    return authors.find((item) => slugsMatch(item.slug, slug));
}
export const absoluteUrl = (path = '/') => `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
export const getToolUrl = (slug: string) => `${site.toolsUrl}/${encodeURIComponent(slug)}/`;
export const formatDate = (value: string) => new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tehran',
}).format(new Date(value));
export const formatNumber = (value: number) => new Intl.NumberFormat('fa-IR').format(value);
