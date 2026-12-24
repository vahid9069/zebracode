import { getAllPosts } from '@/lib/repository';
import { absoluteUrl, postPath, site } from '@/lib/site';

export const dynamic = 'force-static';

const PODCAST_TITLE = 'رادیو زبراکد | برنامه‌نویسی، امنیت و ابزارهای وب';
const PODCAST_SUBTITLE = 'نقد و بررسی عمیق برنامه‌نویسی، امنیت و ابزارهای وب';
const PODCAST_DESCRIPTION =
    'در رادیو زبراکد، هر قسمت یک موضوع تخصصی در دنیای برنامه‌نویسی، توسعه وب، دیتابیس، امنیت و ابزارهای توسعه‌دهندگان را به‌صورت عمیق نقد و بررسی می‌کنیم؛ از مزایا و چالش‌های واقعی در پروداکشن تا مقایسه راهکارهای جایگزین.';
const PODCAST_AUTHOR = 'تیم تحریریه زبراکد';
const PODCAST_EMAIL = (process.env.NEXT_PUBLIC_PODCAST_EMAIL || 'vahid.vb90@gmail.com').trim();

function escapeXml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function escapeCdata(value: string): string {
    return value.replace(/]]>/g, ']]]]><![CDATA[>');
}

function toRfc2822(dateInput?: string): string {
    const parsed = dateInput ? new Date(dateInput) : new Date();
    return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}

function detectAudioMime(url: string): string {
    const clean = url.split(/[?#]/)[0].toLowerCase();
    if (clean.endsWith('.m4a') || clean.endsWith('.mp4')) return 'audio/mp4';
    if (clean.endsWith('.ogg') || clean.endsWith('.oga')) return 'audio/ogg';
    if (clean.endsWith('.wav')) return 'audio/wav';
    return 'audio/mpeg';
}

function parseDurationSeconds(duration?: string): number {
    if (!duration) return 22 * 60;
    const parts = duration.trim().split(':').map((n) => Number(n));
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 22 * 60;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 22 * 60;
}

function normalizeDuration(duration?: string): string {
    if (!duration) return '22:00';
    const trimmed = duration.trim();
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) return trimmed;
    return '22:00';
}

export async function GET() {
    const posts = await getAllPosts();
    const episodes = posts
        .filter((post) => !post.seo?.isNoindex && Boolean(post.reviewAudioUrl))
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    const feedUrl = absoluteUrl('/podcast.xml');
    const siteLink = absoluteUrl('/');
    const coverUrl = absoluteUrl('/podcast-cover.jpg');
    const lastBuildDate = episodes[0]?.publishedAt ? toRfc2822(episodes[0].publishedAt) : new Date().toUTCString();
    const year = new Date().getUTCFullYear();

    const itemsXml = episodes
        .map((post) => {
            const audioUrl = post.reviewAudioUrl!;
            const articleUrl = absoluteUrl(postPath(post.slug));
            const pubDate = toRfc2822(post.publishedAt);
            const mimeType = detectAudioMime(audioUrl);
            const durationStr = normalizeDuration(post.reviewAudioDuration);
            // Positive byte-length estimate (~96 kbps = 12,000 bytes/sec) required by Apple/Castbox validators
            const estimatedBytes = Math.max(1024 * 1024, Math.round(parseDurationSeconds(durationStr) * 12000));
            const episodeImage = post.featuredImage?.url || coverUrl;
            const summaryText = `${post.excerpt}\n\nمطالعه متن کامل مقاله و مشاهده مثال‌ها در وبلاگ زبراکد: ${articleUrl}`;
            const htmlNotes = `<p>${escapeXml(post.excerpt)}</p><p>مطالعه متن کامل مقاله، مثال‌های کد و ابزارهای مرتبط در وبلاگ زبراکد:<br/><a href="${escapeXml(articleUrl)}">${escapeXml(post.title)}</a></p><p>ابزارهای رایگان توسعه‌دهندگان: <a href="${escapeXml(site.toolsUrl)}">${escapeXml(site.toolsUrl)}</a></p>`;

            return [
                '        <item>',
                `            <title>${escapeXml(post.title)}</title>`,
                `            <link>${escapeXml(articleUrl)}</link>`,
                `            <guid isPermaLink="false">${escapeXml(`zebracode-radio-${post.slug}`)}</guid>`,
                `            <pubDate>${pubDate}</pubDate>`,
                `            <description>${escapeXml(summaryText)}</description>`,
                `            <content:encoded><![CDATA[${escapeCdata(htmlNotes)}]]></content:encoded>`,
                `            <enclosure url="${escapeXml(audioUrl)}" length="${estimatedBytes}" type="${mimeType}" />`,
                `            <itunes:title>${escapeXml(post.title)}</itunes:title>`,
                `            <itunes:author>${escapeXml(post.author.name || PODCAST_AUTHOR)}</itunes:author>`,
                `            <itunes:summary>${escapeXml(summaryText)}</itunes:summary>`,
                `            <itunes:duration>${escapeXml(durationStr)}</itunes:duration>`,
                '            <itunes:explicit>false</itunes:explicit>',
                '            <itunes:episodeType>full</itunes:episodeType>',
                `            <itunes:image href="${escapeXml(episodeImage)}" />`,
                '        </item>',
            ].join('\n');
        })
        .join('\n');

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">',
        '    <channel>',
        `        <title>${escapeXml(PODCAST_TITLE)}</title>`,
        `        <link>${escapeXml(siteLink)}</link>`,
        `        <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
        '        <language>fa</language>',
        `        <copyright>© ${year} زبراکد (ZebraCode)</copyright>`,
        `        <lastBuildDate>${lastBuildDate}</lastBuildDate>`,
        `        <description>${escapeXml(PODCAST_DESCRIPTION)}</description>`,
        `        <itunes:subtitle>${escapeXml(PODCAST_SUBTITLE)}</itunes:subtitle>`,
        `        <itunes:author>${escapeXml(PODCAST_AUTHOR)}</itunes:author>`,
        `        <itunes:summary>${escapeXml(PODCAST_DESCRIPTION)}</itunes:summary>`,
        '        <itunes:type>episodic</itunes:type>',
        '        <itunes:explicit>false</itunes:explicit>',
        '        <itunes:owner>',
        `            <itunes:name>${escapeXml(PODCAST_AUTHOR)}</itunes:name>`,
        `            <itunes:email>${escapeXml(PODCAST_EMAIL)}</itunes:email>`,
        '        </itunes:owner>',
        `        <itunes:image href="${escapeXml(coverUrl)}" />`,
        '        <image>',
        `            <url>${escapeXml(coverUrl)}</url>`,
        `            <title>${escapeXml(PODCAST_TITLE)}</title>`,
        `            <link>${escapeXml(siteLink)}</link>`,
        '        </image>',
        '        <itunes:category text="Technology" />',
        itemsXml,
        '    </channel>',
        '</rss>',
    ].join('\n');

    return new Response(xml, {
        headers: {
            'Content-Type': 'application/rss+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
        },
    });
}
