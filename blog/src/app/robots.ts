import type { MetadataRoute } from 'next';
import { absoluteUrl, BLOG_BASE_PATH, site } from '@/lib/site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
    if (!site.indexable) {
        return { rules: { userAgent: '*', disallow: '/' } };
    }
    return {
        rules: { userAgent: '*', allow: BLOG_BASE_PATH ? `${BLOG_BASE_PATH}/` : '/' },
        sitemap: absoluteUrl('/sitemap.xml'),
    };
}
