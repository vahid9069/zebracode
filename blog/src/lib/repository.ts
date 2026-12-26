import { categories } from '@/content/categories';
import { curlToFetchGuide } from '@/content/curl-to-fetch-guide';
import { envFileGuide } from '@/content/env-file-guide';
import { httpStatusGuide } from '@/content/http-status-guide';
import { invisibleWhitespace } from '@/content/invisible-whitespace';
import { jsonDebugging } from '@/content/json-debugging';
import { jsonToTypescript } from '@/content/json-to-typescript';
import { jwtVerification } from '@/content/jwt-verification';
import { uuidV4V7 } from '@/content/uuid-v4-v7';
import type { AuthorProfile, Category, FeaturedImage, InlineToken, Post, PostComment, PostSummary, RankMathSeo, SiteSocialLinks, ToolLink } from '@/lib/types';
import { getAuthorSlug, slugsMatch } from '@/lib/site';

// Static data behind an async repository boundary for a future API; no WordPress connection yet.
const fallbackPosts: Post[] = [
    jsonDebugging, jsonToTypescript, uuidV4V7, jwtVerification,
    curlToFetchGuide, httpStatusGuide, invisibleWhitespace, envFileGuide,
].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));

const ZEBRACODE_TOOLS_MAP: Record<string, { title: string; description: string }> = {
    'json-to-big-query': { title: 'تبدیل JSON به BigQuery Schema', description: 'تولید ساختار جدول BigQuery از داده‌های JSON در مرورگر' },
    'json-format': { title: 'فرمتر و زیباساز JSON', description: 'اعتبارسنجی، تورفتگی و فرمت سریع داده‌های JSON بدون ارسال به سرور' },
    'json-schema-validator': { title: 'اعتبارسنجی JSON Schema', description: 'بررسی انطباق مستندات JSON با اسکیماهای استاندارد Draft 7 و 2020-12' },
    'json-to-typescript': { title: 'تبدیل JSON به تایپ‌های TypeScript', description: 'تولید خودکار Interface و Type از ساختارهای پیچیده JSON' },
    'jwt-encoder-verifier': { title: 'آنالیزور و اعتبارسنجی JWT', description: 'دیکود و بررسی ساختار Header، Payload و امضای توکن‌های JWT' },
    'hash-generator': { title: 'تولیدکننده هش امنیتی (SHA/MD5)', description: 'محاسبه کلاینت‌ساید هشدارهای SHA-256، SHA-512 و MD5' },
    'uuid-generator': { title: 'تولیدکننده UUID v4 و v7', description: 'ایجاد شناسه‌های استاندارد تصادفی و مرتب‌شده بر اساس زمان' },
    'curl-to-fetch': { title: 'تبدیل دستور cURL به Fetch / Axios', description: 'تولید کدهای JavaScript و TypeScript تمیز از فراخوانی‌های cURL' },
    'http-status-lookup': { title: 'مرجع کدهای وضعیت HTTP', description: 'جستجو و راهنمای رفع خطاهای ۲۰۰، ۴۰۰ و ۵۰۰ همراه با نمونه کد' },
    'whitespace-inspector': { title: 'شناسایی کاراکترهای مخفی و نامرئی', description: 'کشف فواصل مجازی، کاراکترهای Zero-Width و نیم‌فاصله‌های ناخواسته' },
    'line-ending-converter': { title: 'تبدیل پایان خطوط (LF / CRLF)', description: 'استانداردسازی فرمت فایل‌های متنی میان لینوکس و ویندوز' },
    'env-parser': { title: 'اعتبارسنجی و فرمتر فایل .env', description: 'بررسی متغیرهای محیطی، کشف خطاهای نگارشی و تولید قالب نمونه' },
    'docker-compose-validator': { title: 'اعتبارسنجی Docker Compose', description: 'بررسی فرمت YAML و ساختار کانفیگ سرویس‌های داکر' },
};

const remoteCategorySlugs = new Set(['tech-trends', 'development', 'tools', 'network', 'data', 'security']);

async function getPosts(): Promise<Post[]> {
    const endpoint = process.env.WORDPRESS_BLOG_API_URL?.trim();
    if (!endpoint) return fallbackPosts;

    try {
        const fetchOptions: RequestInit = process.env.NODE_ENV === 'development'
            ? { cache: 'no-store' }
            : { cache: 'force-cache' };
        const baseUrl = endpoint.replace(/\/$/, '');
        const response = await fetch(`${baseUrl}/posts?per_page=100&page=1`, fetchOptions);
        if (!response.ok) return fallbackPosts;

        const payload = await response.json() as { items?: unknown[]; total_pages?: number } | unknown[];
        const extractItems = (p: typeof payload): unknown[] =>
            Array.isArray(p) ? p : (p && typeof p === 'object' && Array.isArray(p.items) ? p.items : []);

        const allRawItems: unknown[] = [...extractItems(payload)];
        const totalPages = !Array.isArray(payload) && typeof payload?.total_pages === 'number'
            ? Math.min(Math.max(1, payload.total_pages), 50)
            : 1;

        for (let page = 2; page <= totalPages; page++) {
            const pageRes = await fetch(`${baseUrl}/posts?per_page=100&page=${page}`, fetchOptions);
            if (!pageRes.ok) break;
            const pagePayload = await pageRes.json() as { items?: unknown[] } | unknown[];
            allRawItems.push(...extractItems(pagePayload));
        }

        const remotePosts = allRawItems.map(toPost).filter((post): post is Post => post !== undefined);
        if (process.env.NODE_ENV === 'development') {
            console.log(`[Blog API] Connected to WordPress: ${remotePosts.length} post(s) found.`);
        }
        return remotePosts.length > 0 ? remotePosts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)) : fallbackPosts;
    } catch (err) {
        if (process.env.NODE_ENV === 'development') {
            console.warn('[Blog API] Connection failed, using fallback:', err);
        }
        return fallbackPosts;
    }
}

export function toPost(value: unknown): Post | undefined {
    if (!value || typeof value !== 'object') return undefined;
    const item = value as Record<string, unknown>;
    let slug = typeof item.slug === 'string' ? item.slug.trim() : '';
    try {
        if (slug.includes('%')) {
            slug = decodeURIComponent(slug);
        }
    } catch {
        // preserve original slug
    }
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!slug || !title) return undefined;

    const categoryValue = typeof item.category === 'string' && item.category.trim()
        ? item.category.trim()
        : 'development';
    const tags = Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === 'string') : [];
    const authorValue = item.author && typeof item.author === 'object' ? item.author as Record<string, unknown> : {};
    const rawAuthorName = typeof authorValue.name === 'string' ? authorValue.name.trim() : '';
    const isEditorialAuthor = !rawAuthorName || rawAuthorName.toLowerCase() === 'admin';
    const rawAvatarUrl = typeof authorValue.avatar_url === 'string' && /^https?:\/\//i.test(authorValue.avatar_url.trim())
        ? authorValue.avatar_url.trim()
        : undefined;
    const rawAuthorSlug = typeof authorValue.slug === 'string' && authorValue.slug.trim()
        ? authorValue.slug.trim()
        : undefined;
    const rawAuthorWebsite = typeof authorValue.website === 'string' && /^https?:\/\//i.test(authorValue.website.trim())
        ? authorValue.website.trim()
        : undefined;
    const author = isEditorialAuthor
        ? {
            slug: 'zebracode-editorial',
            name: 'تحریریه زبراکد',
            role: 'تیم فنی و تولید محتوا',
            bio: 'در تحریریه زبراکد، چالش‌های واقعی برنامه‌نویسی و مهندسی نرم‌افزار را با مثال‌های کاربردی و ابزارهای تعاملی بررسی می‌کنیم.',
            initials: 'ZC',
            ...(rawAvatarUrl ? { avatarUrl: rawAvatarUrl } : {}),
            ...(rawAuthorWebsite ? { website: rawAuthorWebsite } : {}),
        }
        : {
            slug: getAuthorSlug({ slug: rawAuthorSlug, name: rawAuthorName }),
            name: rawAuthorName,
            role: typeof authorValue.role === 'string' && authorValue.role.trim() ? authorValue.role.trim() : 'نویسنده',
            bio: typeof authorValue.bio === 'string' && authorValue.bio.trim() ? authorValue.bio.trim() : 'یادداشت‌های کاربردی برای ساختن نرم‌افزار بهتر.',
            initials: typeof authorValue.initials === 'string' && authorValue.initials.trim() ? authorValue.initials.trim() : rawAuthorName.slice(0, 2),
            ...(rawAvatarUrl ? { avatarUrl: rawAvatarUrl } : {}),
            ...(rawAuthorWebsite ? { website: rawAuthorWebsite } : {}),
        };

    const faq = Array.isArray(item.faq) ? item.faq.filter((entry): entry is { question: string; answer: string } => Boolean(entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).question === 'string' && typeof (entry as Record<string, unknown>).answer === 'string')) : [];
    const blocks = htmlToBlocks(typeof item.content === 'string' ? item.content : '', faq.length > 0);
    const publishedAt = typeof item.published_at === 'string' ? item.published_at : new Date().toISOString();
    const updatedAt = typeof item.updated_at === 'string' ? item.updated_at : undefined;
    const rawTools = Array.isArray(item.related_tools) ? item.related_tools : [];
    const parsedTools: ToolLink[] = rawTools.map((tool) => {
        if (tool && typeof tool === 'object') {
            const t = tool as Record<string, unknown>;
            const slug = typeof t.slug === 'string' ? t.slug.trim() : '';
            const known = ZEBRACODE_TOOLS_MAP[slug];
            const cleanTitle = typeof t.title === 'string' && t.title.trim()
                ? t.title.trim()
                : (known?.title || slug);
            const cleanDesc = typeof t.description === 'string' && t.description.trim()
                ? t.description.trim()
                : (known?.description || 'ابزار کاربردی توسعه‌دهندگان زبراکد.');
            const cleanUrl = typeof t.url === 'string' && t.url.trim() ? t.url.trim() : undefined;
            const cleanDomain = typeof t.domain === 'string' && t.domain.trim() ? t.domain.trim() : undefined;

            return {
                slug,
                title: cleanTitle,
                description: cleanDesc,
                ...(cleanUrl ? { url: cleanUrl } : {}),
                ...(cleanDomain ? { domain: cleanDomain } : {}),
            };
        }
        const toolSlug = typeof tool === 'string' ? tool.trim() : '';
        const known = ZEBRACODE_TOOLS_MAP[toolSlug];
        return {
            slug: toolSlug,
            title: known?.title || toolSlug,
            description: known?.description || 'ابزار تخصصی و آنلاین زبراکد.',
        };
    }).filter((t) => t.slug);

    // Parse Featured Image
    let featuredImage: FeaturedImage | undefined;
    if (item.featured_image && typeof item.featured_image === 'object') {
        const fi = item.featured_image as Record<string, unknown>;
        if (typeof fi.url === 'string' && fi.url.trim()) {
            const rawAlt = typeof fi.alt === 'string' ? fi.alt.trim() : '';
            const isGeneratedFilename = /^(?:Gemini[\s_-]+Generated[\s_-]+Image|ChatGPT[\s_-]+Image|DALL[\s_-]*E|IMG[\s_-]*\d+|Screenshot[\s_-]*\d*|image[\s_-]*\d+)/i.test(rawAlt);
            featuredImage = {
                url: fi.url.trim(),
                width: typeof fi.width === 'number' ? fi.width : undefined,
                height: typeof fi.height === 'number' ? fi.height : undefined,
                alt: rawAlt && !isGeneratedFilename ? rawAlt : title,
            };
        }
    }

    // Parse Rank Math SEO metadata
    const seoRaw = item.seo && typeof item.seo === 'object' ? item.seo as Record<string, unknown> : {};
    const metaDescription = typeof seoRaw.description === 'string' && seoRaw.description.trim()
        ? seoRaw.description.trim()
        : typeof item.meta_description === 'string' && item.meta_description.trim()
            ? item.meta_description.trim()
            : undefined;

    const seo: RankMathSeo = {
        title: typeof seoRaw.title === 'string' && seoRaw.title.trim() ? seoRaw.title.trim() : title,
        description: metaDescription,
        focusKeyword: typeof seoRaw.focus_keyword === 'string' ? seoRaw.focus_keyword : undefined,
        canonicalUrl: typeof seoRaw.canonical_url === 'string' && seoRaw.canonical_url.trim() ? seoRaw.canonical_url.trim() : undefined,
        robots: Array.isArray(seoRaw.robots) ? seoRaw.robots.filter((r): r is string => typeof r === 'string') : undefined,
        isNoindex: Boolean(seoRaw.is_noindex),
        isNofollow: Boolean(seoRaw.is_nofollow),
        ogTitle: typeof seoRaw.og_title === 'string' ? seoRaw.og_title : undefined,
        ogDescription: typeof seoRaw.og_description === 'string' ? seoRaw.og_description : undefined,
        ogImage: typeof seoRaw.og_image === 'string' ? seoRaw.og_image : featuredImage?.url,
        twitterTitle: typeof seoRaw.twitter_title === 'string' ? seoRaw.twitter_title : undefined,
        twitterDescription: typeof seoRaw.twitter_description === 'string' ? seoRaw.twitter_description : undefined,
        twitterImage: typeof seoRaw.twitter_image === 'string' ? seoRaw.twitter_image : undefined,
    };

    const totalWords = blocks.reduce((total, block) => {
        switch (block.type) {
            case 'paragraph':
                return total + block.text.split(/\s+/).filter(Boolean).length;
            case 'heading':
                return total + block.title.split(/\s+/).filter(Boolean).length;
            case 'list':
                return total + block.items.reduce((sum, item) => sum + item.split(/\s+/).filter(Boolean).length, 0);
            case 'callout':
                return total + (block.title + ' ' + block.text).split(/\s+/).filter(Boolean).length;
            case 'table':
                return total + block.headers.reduce((sum, h) => sum + h.split(/\s+/).filter(Boolean).length, 0) +
                    block.rows.reduce((sum, row) => sum + row.reduce((rs, cell) => rs + cell.split(/\s+/).filter(Boolean).length, 0), 0);
            case 'code':
                return total + Math.round(block.code.split(/\s+/).filter(Boolean).length * 0.5);
            default:
                return total;
        }
    }, 0);
    const readingMinutes = Math.max(1, Math.ceil(totalWords / 220));

    const parsedComments: PostComment[] = Array.isArray(item.comments)
        ? item.comments
            .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
            .map((c) => ({
                id: typeof c.id === 'number' ? c.id : Number(c.id) || 0,
                parentId: typeof c.parent_id === 'number' ? c.parent_id : Number(c.parent_id) || 0,
                authorName: typeof c.author_name === 'string' ? c.author_name.trim() : 'کاربر',
                ...(typeof c.avatar_url === 'string' && /^https?:\/\//i.test(c.avatar_url.trim()) ? { avatarUrl: c.avatar_url.trim() } : {}),
                content: typeof c.content === 'string' ? c.content.trim() : '',
                date: typeof c.date === 'string' ? c.date : new Date().toISOString(),
                isAdmin: Boolean(c.is_admin),
                likes: typeof c.likes === 'number' ? c.likes : Number(c.likes) || 0,
            }))
            .filter((c) => c.id > 0 && c.content.length > 0)
        : [];

    return {
        slug,
        title,
        excerpt: typeof item.excerpt === 'string' ? item.excerpt : '',
        category: categoryValue as Post['category'],
        kind: 'guide',
        level: 'intermediate',
        publishedAt,
        ...(updatedAt ? { updatedAt } : {}),
        readingMinutes,
        featured: Boolean(item.featured),
        cover: categoryValue === 'security' ? 'security' : categoryValue === 'network' ? 'network' : 'code',
        tags,
        author,
        blocks,
        tools: parsedTools,
        faq,
        references: [],
        ...(metaDescription ? { metaDescription } : {}),
        ...(featuredImage ? { featuredImage } : {}),
        seo,
        ...(typeof item.disable_ads === 'boolean' ? { disableAds: item.disable_ads } : {}),
        ...(Array.isArray(item.ads) ? { ads: item.ads } : {}),
        ...(parsedComments.length > 0 ? { comments: parsedComments } : {}),
        ...(typeof item.audio_url === 'string' && /^https?:\/\//i.test(item.audio_url.trim()) ? { audioUrl: item.audio_url.trim() } : {}),
        ...(typeof item.audio_duration === 'string' && item.audio_duration.trim() ? { audioDuration: item.audio_duration.trim() } : {}),
        ...(typeof item.review_audio_url === 'string' && /^https?:\/\//i.test(item.review_audio_url.trim()) ? { reviewAudioUrl: item.review_audio_url.trim() } : {}),
        ...(typeof item.review_audio_duration === 'string' && item.review_audio_duration.trim() ? { reviewAudioDuration: item.review_audio_duration.trim() } : {}),
        views: typeof item.views === 'number' ? item.views : Number(item.views) || 0,
        likes: typeof item.likes === 'number' ? item.likes : Number(item.likes) || 0,
    };
}

function parseInlineTokens(html: string): InlineToken[] {
    const tokens: InlineToken[] = [];
    const inlinePattern = /<(a)\s+[^>]*href=(["'])([^"']+)\2[^>]*>([\s\S]*?)<\/a>|<(strong|b)(?:\s[^>]*)?>([\s\S]*?)<\/\5>|<(code)(?:\s[^>]*)?>([\s\S]*?)<\/code>/gi;
    let lastIndex = 0;
    let m: RegExpExecArray | null;

    while ((m = inlinePattern.exec(html)) !== null) {
        if (m.index > lastIndex) {
            const plain = stripHtml(html.slice(lastIndex, m.index), false);
            if (plain) tokens.push({ type: 'text', text: plain });
        }

        if (m[1]) {
            const rawHref = m[3].trim();
            const linkText = stripHtml(m[4]);
            if (linkText) {
                if (/^(https?:\/\/|\/)/i.test(rawHref)) {
                    const isExternal = /^https?:\/\//i.test(rawHref) && !/^https?:\/\/(?:[a-z0-9-]+\.)?zebracode\.ir\b/i.test(rawHref);
                    tokens.push({ type: 'link', text: linkText, href: rawHref, isExternal });
                } else {
                    tokens.push({ type: 'text', text: linkText });
                }
            }
        } else if (m[5]) {
            const boldText = stripHtml(m[6]);
            if (boldText) tokens.push({ type: 'bold', text: boldText });
        } else if (m[7]) {
            const codeText = stripHtml(m[8]);
            if (codeText) tokens.push({ type: 'code', text: codeText });
        }

        lastIndex = inlinePattern.lastIndex;
    }

    if (lastIndex < html.length) {
        const tail = stripHtml(html.slice(lastIndex), false);
        if (tail) tokens.push({ type: 'text', text: tail });
    }

    if (tokens.length > 0 && tokens[0].type === 'text') {
        tokens[0] = { ...tokens[0], text: tokens[0].text.trimStart() };
        if (!tokens[0].text) tokens.shift();
    }
    if (tokens.length > 0 && tokens[tokens.length - 1].type === 'text') {
        const last = tokens[tokens.length - 1];
        const trimmedEnd = last.text.trimEnd();
        if (trimmedEnd) {
            tokens[tokens.length - 1] = { ...last, text: trimmedEnd };
        } else {
            tokens.pop();
        }
    }

    return tokens;
}

export function htmlToBlocks(html: string, stripFaq = false, usedHeadingIds = new Set<string>()): Post['blocks'] {
    const blocks: Array<Post['blocks'][number] & { mergedLeaked?: boolean }> = [];
    if (!html || typeof html !== 'string') {
        return [{ type: 'paragraph', text: 'این مقاله هنوز محتوایی ندارد.' }];
    }

    let processedHtml = html;
    if (stripFaq) {
        processedHtml = processedHtml.replace(/<h2[^>]*>(?:(?!<\/h2>)[\s\S])*(?:پرسش[\s\u200c]*های|سوالات)[\s\u200c]*متداول(?:(?!<\/h2>)[\s\S])*<\/h2>[\s\S]*$/i, '');
    }

    const pattern = /<(figure|div|h[2-6]|p|ul|ol|pre|table|blockquote|img)(?:\s[^>]*)?(?:>([\s\S]*?)<\/\1\s*>|\s*\/>)/gi;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(processedHtml)) !== null) {
        const fullMatch = match[0];
        const tag = match[1].toLowerCase();
        const inner = match[2] ?? '';

        if (tag === 'figure' || tag === 'img') {
            if (tag === 'figure' && /<table\b/i.test(inner)) {
                const headers = [...inner.matchAll(/<th(?:\s[^>]*)?>([\s\S]*?)<\/th>/gi)].map(cell => stripHtml(cell[1])).filter(Boolean);
                const rowMatches = [...inner.matchAll(/<tr(?:\s[^>]*)?>([\s\S]*?)<\/tr>/gi)];
                const rows: string[][] = [];
                for (const rowMatch of rowMatches) {
                    const cells = [...rowMatch[1].matchAll(/<td(?:\s[^>]*)?>([\s\S]*?)<\/td>/gi)].map(cell => stripHtml(cell[1]));
                    if (cells.length > 0) rows.push(cells);
                }
                if (headers.length > 0 || rows.length > 0) {
                    blocks.push({ type: 'table', headers: headers.length ? headers : rows[0], rows: headers.length ? rows : rows.slice(1) });
                }
                continue;
            }
            const imgMatch = fullMatch.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
            if (imgMatch) {
                const url = imgMatch[1];
                const altMatch = imgMatch[0].match(/alt=["']([^"']*)["']/i);
                const alt = altMatch ? stripHtml(altMatch[1]) : '';
                const captionMatch = inner.match(/<figcaption(?:\s[^>]*)?>([\s\S]*?)<\/figcaption>/i);
                const caption = captionMatch ? stripHtml(captionMatch[1]) : undefined;
                blocks.push({
                    type: 'image',
                    url,
                    alt: alt || caption || 'تصویر مقاله',
                    ...(caption ? { caption } : {}),
                });
            }
        } else if (tag === 'div') {
            if (/class=["'][^"']*(?:omni-direct-answer-box|direct-answer|omni-callout)[^"']*["']/i.test(fullMatch)) {
                const titleMatch = inner.match(/<(?:h[3-5]|strong|b)(?:\s[^>]*)?>([\s\S]*?)<\/(?:h[3-5]|strong|b)>/i);
                const title = titleMatch ? stripHtml(titleMatch[1]) : 'پاسخ سریع در یک نگاه';
                const bodyHtml = titleMatch ? inner.replace(titleMatch[0], '') : inner;
                const text = stripHtml(bodyHtml);
                if (text) {
                    blocks.push({ type: 'callout', title, text, tone: 'note' });
                }
            } else if (/<(?:p|h[2-6]|ul|ol|table|pre|figure|blockquote|div)\b/i.test(inner)) {
                blocks.push(...htmlToBlocks(inner, false, usedHeadingIds));
            } else {
                const text = stripHtml(inner);
                if (text) {
                    blocks.push({ type: 'paragraph', text });
                }
            }
        } else if (tag === 'pre') {
            const languageMatch = inner.match(/class=["'][^"']*language-([a-zA-Z0-9_+#.-]+)[^"']*["']/i);
            const code = normalizeExtractedCode(inner).replace(/…/g, '...').replace(/\n{3,}/g, '\n\n');
            if (code) {
                const lang = languageMatch?.[1] ?? 'text';
                const prev = blocks[blocks.length - 1];
                const prevOpenBraces = prev && prev.type === 'code'
                    ? (prev.code.match(/\{/g) || []).length - (prev.code.match(/\}/g) || []).length
                    : 0;
                if (prev && prev.type === 'code' && lang === 'text' && (prev.mergedLeaked || prevOpenBraces > 0)) {
                    prev.code = `${prev.code}\n\n${code}`;
                } else {
                    blocks.push({ type: 'code', language: lang, code });
                }
            }
        } else if (tag === 'ul' || tag === 'ol') {
            const rawItems = [...inner.matchAll(/<li(?:\s[^>]*)?>([\s\S]*?)<\/li>/gi)];
            const items: string[] = [];
            const itemTokens: InlineToken[][] = [];
            for (const item of rawItems) {
                const text = stripHtml(item[1]);
                if (text) {
                    items.push(text);
                    itemTokens.push(parseInlineTokens(item[1]));
                }
            }
            if (items.length) blocks.push({ type: 'list', items, ordered: tag === 'ol', itemTokens });
        } else if (tag === 'table') {
            const headers = [...inner.matchAll(/<th(?:\s[^>]*)?>([\s\S]*?)<\/th>/gi)].map(cell => stripHtml(cell[1])).filter(Boolean);
            const rowMatches = [...inner.matchAll(/<tr(?:\s[^>]*)?>([\s\S]*?)<\/tr>/gi)];
            const rows: string[][] = [];
            for (const rowMatch of rowMatches) {
                const cells = [...rowMatch[1].matchAll(/<td(?:\s[^>]*)?>([\s\S]*?)<\/td>/gi)].map(cell => stripHtml(cell[1]));
                if (cells.length > 0) rows.push(cells);
            }
            if (headers.length > 0 || rows.length > 0) {
                blocks.push({ type: 'table', headers: headers.length ? headers : rows[0], rows: headers.length ? rows : rows.slice(1) });
            }
        } else if (tag === 'blockquote') {
            const text = stripHtml(inner);
            if (text) blocks.push({ type: 'callout', title: 'نکته مهم', text, tone: 'note' });
        } else if (tag.startsWith('h')) {
            const title = stripHtml(inner);
            const level: 2 | 3 = tag === 'h3' ? 3 : 2;
            if (title) {
                const baseId = slugify(title);
                let id = baseId;
                let suffix = 2;
                while (usedHeadingIds.has(id)) {
                    id = `${baseId}-${suffix++}`;
                }
                usedHeadingIds.add(id);
                blocks.push({ type: 'heading', id, title, level });
            }
        } else {
            const extractedCode = tryExtractCodeBlockFromParagraph(inner);
            if (extractedCode) {
                const prev = blocks[blocks.length - 1];
                if (
                    extractedCode.leakedFragment &&
                    prev &&
                    prev.type === 'code' &&
                    (prev.language === extractedCode.language || extractedCode.language === 'text' || prev.language === 'text')
                ) {
                    prev.code = `${prev.code}\n\n${extractedCode.code}`;
                    if (prev.language === 'text' && extractedCode.language !== 'text') {
                        prev.language = extractedCode.language;
                    }
                    prev.mergedLeaked = true;
                } else {
                    blocks.push({
                        type: 'code',
                        language: extractedCode.language,
                        code: extractedCode.code,
                        ...(extractedCode.leakedFragment ? { mergedLeaked: true } : {}),
                    });
                }
            } else {
                const text = stripHtml(inner);
                if (text) {
                    const tokens = parseInlineTokens(inner);
                    blocks.push({ type: 'paragraph', text, ...(tokens.length ? { tokens } : {}) });
                }
            }
        }
    }
    const cleanBlocks: Post['blocks'] = blocks.map((block) => {
        if (block.type === 'code' && 'mergedLeaked' in block) {
            return { type: 'code', language: block.language, code: block.code };
        }
        return block;
    });
    return cleanBlocks.length ? cleanBlocks : [{ type: 'paragraph', text: stripHtml(processedHtml) || 'این مقاله هنوز محتوایی ندارد.' }];
}

const CODE_LANG_HINT_RE = /^(?:php|js|javascript|ts|typescript|tsx|jsx|sql|mysql|postgres|postgresql|python|py|bash|sh|shell|zsh|json|html|css|scss|yaml|yml|xml|go|rust|java|c|cpp|csharp|cs|ruby|rb|swift|kotlin|dart|diff|ini|toml|nginx|apache|dockerfile|graphql)$/i;
const CODE_STATEMENT_RE = /(?:\n|;|=>|->|<\?php|[{}]|(?:^|\s)(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|function|const|let|var|return|import|export)\s)/i;
const SERVER_CONFIG_RE = /(?:add_header\s+|server\s*\{|location\s+\/|proxy_pass\s+|Header\s+set\s+)/i;

function splitCollapsedStatements(code: string): string {
    if (code.includes('\n')) return code;
    let out = '';
    let inSingle = false;
    let inDouble = false;
    let escaped = false;

    for (let i = 0; i < code.length; i++) {
        const ch = code[i];
        if (escaped) {
            out += ch;
            escaped = false;
            continue;
        }
        if (ch === '\\' && (inSingle || inDouble)) {
            out += ch;
            escaped = true;
            continue;
        }
        if (ch === "'" && !inDouble) {
            inSingle = !inSingle;
            out += ch;
            continue;
        }
        if (ch === '"' && !inSingle) {
            inDouble = !inDouble;
            out += ch;
            continue;
        }
        out += ch;
        if (ch === ';' && !inSingle && !inDouble) {
            let j = i + 1;
            while (j < code.length && (code[j] === ' ' || code[j] === '\t')) {
                j++;
            }
            if (j > i + 1 && j < code.length) {
                out += '\n';
                i = j - 1;
            }
        }
    }
    return out;
}

function isMostlyLatin(text: string): boolean {
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    const totalLetters = (text.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
    return totalLetters > 0 && latin / totalLetters > 0.7;
}

function formatRecoveredCode(raw: string): string {
    const cleaned = raw
        .replace(/^`+|`+$/g, '')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/…/g, '...')
        .trim();
    return splitCollapsedStatements(cleaned).trim();
}

function decodeHtmlEntities(value: string): string {
    return value
        .replace(/&nbsp;/gi, ' ')
        .replace(/&zwnj;/gi, '\u200c')
        .replace(/&quot;/gi, '"')
        .replace(/&#0*39;|&apos;/gi, "'")
        .replace(/&#8217;/g, '’')
        .replace(/&#8216;/g, '‘')
        .replace(/&#8220;/g, '“')
        .replace(/&#8221;/g, '”')
        .replace(/&#8211;/g, '–')
        .replace(/&#8212;/g, '—')
        .replace(/&#(\d+);/g, (_, dec) => {
            const code = Number(dec);
            return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
        })
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
            const code = parseInt(hex, 16);
            return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
        })
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&amp;/gi, '&');
}

function normalizeExtractedCode(raw: string): string {
    const unwrapped = raw
        .replace(/^\s*<code(?:\s[^>]*)?>/i, '')
        .replace(/<\/code>\s*$/i, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/?(?:span|strong|em|b|i)\b[^>]*>/gi, '');

    return decodeHtmlEntities(unwrapped)
        .replace(/([:=(\[{,\s])”(?=[,;\s)\]}]|$)/g, "$1''")
        .replace(/^([ \t]*)—([ \t])/gm, '$1--$2')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .trim();
}

function tryExtractCodeBlockFromParagraph(inner: string): { type: 'code'; language: string; code: string; leakedFragment?: boolean } | null {
    const singleCodeMatch = inner.match(
        /^\s*<code(?:\s+[^>]*class=["'][^"']*language-([a-zA-Z0-9_+#.-]+)[^"']*["'][^>]*)?[^>]*>([\s\S]*?)<\/code>\s*$/i
    );
    if (singleCodeMatch) {
        const lang = singleCodeMatch[1]?.trim() || '';
        const code = formatRecoveredCode(normalizeExtractedCode(singleCodeMatch[2]));
        if (code && (lang || CODE_STATEMENT_RE.test(code) || SERVER_CONFIG_RE.test(code))) {
            return { type: 'code', language: lang || 'text', code };
        }
    }

    const decoded = normalizeExtractedCode(inner);
    if (!decoded) return null;

    const tripleFenceMatch = decoded.match(/^```([a-zA-Z0-9_+#.-]*)[ \t]*(?:\r?\n|\s+)([\s\S]*?)(?:```)?$/);
    if (tripleFenceMatch) {
        const lang = tripleFenceMatch[1].trim() || 'text';
        const code = formatRecoveredCode(tripleFenceMatch[2]);
        if (code && (decoded.endsWith('```') || CODE_LANG_HINT_RE.test(lang) || CODE_STATEMENT_RE.test(code))) {
            return { type: 'code', language: lang, code };
        }
    }

    const strayStartMatch = decoded.match(/^`([a-zA-Z0-9_+#.-]+)(?:[ \t]*\r?\n|[ \t]+)([\s\S]+)$/);
    if (strayStartMatch) {
        const lang = strayStartMatch[1].trim();
        const body = strayStartMatch[2];
        const hasClosingTick = body.endsWith('`');
        const code = formatRecoveredCode(body);
        if (
            code &&
            (CODE_LANG_HINT_RE.test(lang) || (hasClosingTick && (CODE_STATEMENT_RE.test(code) || SERVER_CONFIG_RE.test(code))))
        ) {
            return { type: 'code', language: lang, code };
        }
    }

    if (decoded.endsWith('`') && !decoded.startsWith('`') && isMostlyLatin(decoded) && (CODE_STATEMENT_RE.test(decoded) || SERVER_CONFIG_RE.test(decoded))) {
        const code = formatRecoveredCode(decoded);
        if (code) {
            return {
                type: 'code',
                language: SERVER_CONFIG_RE.test(code) ? 'nginx' : 'text',
                code,
            };
        }
    }

    if (SERVER_CONFIG_RE.test(decoded) && decoded.includes(';') && isMostlyLatin(decoded)) {
        const code = formatRecoveredCode(decoded);
        if (code) {
            const lang = /Header\s+set\s+/i.test(code) ? 'apache' : 'nginx';
            return { type: 'code', language: lang, code };
        }
    }

    const CODE_DECL_START_RE = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:import|interface|type|const|let|var|function|class|enum|return|def|pub|fn|struct|package)\b/;
    if (
        !(/[\u0600-\u06FF]{2,}/.test(decoded)) &&
        isMostlyLatin(decoded) &&
        CODE_DECL_START_RE.test(decoded) &&
        CODE_STATEMENT_RE.test(decoded)
    ) {
        const code = formatRecoveredCode(decoded);
        if (code) {
            const isTs = /\b(?:interface|type)\s+[A-Z]|\bPayloadAction\b|:\s*(?:string|number|boolean|void|unknown|any)\b/.test(code);
            return { type: 'code', language: isTs ? 'typescript' : 'text', code, leakedFragment: true };
        }
    }

    return null;
}

function stripHtml(value: string, trim = true): string {
    const normalized = decodeHtmlEntities(value.replace(/<[^>]+>/g, ''))
        .replace(/\s+/g, ' ');
    return trim ? normalized.trim() : normalized;
}

function slugify(value: string): string {
    return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
}

function summarize(post: Post): PostSummary {
    return {
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        category: post.category,
        kind: post.kind,
        level: post.level,
        publishedAt: post.publishedAt,
        ...(post.updatedAt ? { updatedAt: post.updatedAt } : {}),
        readingMinutes: post.readingMinutes,
        featured: post.featured,
        cover: post.cover,
        tags: [...post.tags],
        author: { ...post.author },
        ...(post.featuredImage ? { featuredImage: { ...post.featuredImage } } : {}),
        ...(post.seo ? { seo: { ...post.seo } } : {}),
        ...(typeof post.views === 'number' ? { views: post.views } : {}),
        ...(typeof post.likes === 'number' ? { likes: post.likes } : {}),
    };
}

export async function getAllPosts(): Promise<Post[]> {
    return structuredClone(await getPosts());
}

export async function getPostSummaries(): Promise<PostSummary[]> {
    return (await getPosts()).map(summarize);
}

export async function getPostBySlug(slug: string): Promise<Post | undefined> {
    const rawSlug = slug.trim();
    let decodedSlug = rawSlug;
    try {
        decodedSlug = decodeURIComponent(rawSlug);
    } catch {}

    const endpoint = process.env.WORDPRESS_BLOG_API_URL?.trim();
    if (endpoint) {
        try {
            const singleUrl = `${endpoint.replace(/\/$/, '')}/posts/${encodeURIComponent(decodedSlug)}`;
            const fetchOptions: RequestInit = process.env.NODE_ENV === 'development'
                ? { cache: 'no-store' }
                : { cache: 'force-cache' };
            const response = await fetch(singleUrl, fetchOptions);
            if (response.ok) {
                const payload = await response.json() as { post?: unknown; success?: boolean };
                if (payload && payload.post) {
                    const post = toPost(payload.post);
                    if (post) return structuredClone(post);
                }
            }
        } catch {
            // fallback to finding in all posts
        }
    }
    const posts = await getPosts();
    const post = posts.find(item => item.slug === decodedSlug || item.slug === rawSlug || encodeURIComponent(item.slug) === rawSlug);
    return post ? structuredClone(post) : undefined;
}

export async function getCategories(): Promise<Category[]> {
    const endpoint = process.env.WORDPRESS_BLOG_API_URL?.trim();
    if (endpoint) {
        try {
            const fetchOptions: RequestInit = process.env.NODE_ENV === 'development'
                ? { cache: 'no-store' }
                : { cache: 'force-cache' };
            const res = await fetch(`${endpoint.replace(/\/$/, '')}/categories`, fetchOptions);
            if (res.ok) {
                const data = await res.json() as { success?: boolean; categories?: Array<{ id: number; name: string; slug: string; count?: number; description?: string }> };
                if (data && Array.isArray(data.categories) && data.categories.length > 0) {
                    const symbolMap: Record<string, string> = {
                        'tech-trends': '⚡',
                        development: '</>',
                        tools: '🛠',
                        network: '↔',
                        data: '{}',
                        security: '#',
                        productivity: '¶',
                        programming: '</>',
                        ai: '✦',
                        'tech-news': '⚡',
                    };
                    return data.categories.map((c) => ({
                        slug: c.slug,
                        name: c.name,
                        description: c.description || `راهنماها و مقالات مرتبط با ${c.name}.`,
                        symbol: symbolMap[c.slug] || '✦',
                        count: c.count,
                    }));
                }
            }
        } catch {
            // fallback
        }
    }
    return categories.map(category => ({ ...category }));
}

export async function getPostsByCategory(slug: string): Promise<PostSummary[]> {
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {}
    return (await getPosts())
        .filter(post => post.category === slug || post.category === decodedSlug)
        .map(summarize);
}

export async function getAuthors(): Promise<AuthorProfile[]> {
    const posts = await getPosts();
    const map = new Map<string, AuthorProfile>();

    for (const post of posts) {
        const slug = getAuthorSlug(post.author);
        const existing = map.get(slug);
        if (existing) {
            existing.postCount += 1;
            if (!existing.avatarUrl && post.author.avatarUrl) {
                existing.avatarUrl = post.author.avatarUrl;
            }
            if (!existing.website && post.author.website) {
                existing.website = post.author.website;
            }
        } else {
            map.set(slug, {
                ...post.author,
                slug,
                postCount: 1,
            });
        }
    }

    return Array.from(map.values()).sort((a, b) => b.postCount - a.postCount || a.name.localeCompare(b.name, 'fa'));
}

export async function getPostsByAuthor(slug: string): Promise<PostSummary[]> {
    const posts = await getPosts();
    return posts
        .filter((post) => slugsMatch(getAuthorSlug(post.author), slug))
        .map(summarize);
}

export async function getRelatedPosts(post: Post, limit = 3): Promise<PostSummary[]> {
    const others = (await getPosts()).filter(candidate => candidate.slug !== post.slug);
    const ordered = [
        ...others.filter(candidate => candidate.category === post.category),
        ...others.filter(candidate => candidate.category !== post.category),
    ];
    return ordered.slice(0, Math.max(0, Math.floor(limit))).map(summarize);
}

export async function getSiteBranding(): Promise<{ logoUrl?: string; faviconUrl?: string; socialLinks?: SiteSocialLinks }> {
    const endpoint = process.env.WORDPRESS_BLOG_API_URL?.trim();
    const defaultSocial: SiteSocialLinks = {
        telegram: 'https://t.me/zebracode_ir',
        bale: 'https://ble.ir/zebracode_ir',
        rubika: 'https://rubika.ir/zebracode_ir',
    };
    if (!endpoint) return { socialLinks: defaultSocial };

    try {
        const fetchOptions: RequestInit = process.env.NODE_ENV === 'development'
            ? { cache: 'no-store' }
            : { cache: 'force-cache' };
        const res = await fetch(`${endpoint.replace(/\/$/, '')}/site-settings`, fetchOptions);
        if (!res.ok) return { socialLinks: defaultSocial };
        const data = await res.json() as { logo_url?: string; favicon_url?: string; social_links?: Record<string, unknown> };
        const rawSocial = data.social_links && typeof data.social_links === 'object' ? data.social_links : {};
        const pickUrl = (val: unknown, fallback = '') => (typeof val === 'string' && /^https?:\/\//i.test(val.trim()) ? val.trim() : fallback);
        return {
            ...(typeof data.logo_url === 'string' && data.logo_url.trim() ? { logoUrl: data.logo_url.trim() } : {}),
            ...(typeof data.favicon_url === 'string' && data.favicon_url.trim() ? { faviconUrl: data.favicon_url.trim() } : {}),
            socialLinks: {
                telegram: pickUrl(rawSocial.telegram, defaultSocial.telegram),
                bale: pickUrl(rawSocial.bale, defaultSocial.bale),
                rubika: pickUrl(rawSocial.rubika, defaultSocial.rubika),
                ...(pickUrl(rawSocial.github) ? { github: pickUrl(rawSocial.github) } : {}),
            },
        };
    } catch {
        return { socialLinks: defaultSocial };
    }
}

export { filterPosts } from './search';
