import type { MetadataRoute } from 'next';
import { getAllPosts, getAuthors } from '@/lib/repository';
import { absoluteUrl, authorPath, postPath } from '@/lib/site';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [posts, authors] = await Promise.all([getAllPosts(), getAuthors()]);
    const indexablePosts = posts.filter((post) => !post.seo?.isNoindex);
    return [
        ...indexablePosts.map((post) => ({
            url: absoluteUrl(postPath(post.slug)),
            lastModified: post.updatedAt || post.publishedAt,
            priority: 0.8,
        })),
        ...authors.map((author) => ({
            url: absoluteUrl(authorPath(author.slug)),
            priority: 0.6,
        })),
    ];
}
