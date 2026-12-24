import type { MetadataRoute } from 'next';
import { getAllPosts, getAuthors, getCategories } from '@/lib/repository';
import { absoluteUrl, authorPath, categoryPath, postPath } from '@/lib/site';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [posts, categories, authors] = await Promise.all([getAllPosts(), getCategories(), getAuthors()]);
    const indexablePosts = posts.filter((post) => !post.seo?.isNoindex);
    const latestPostDate = indexablePosts[0]?.updatedAt || indexablePosts[0]?.publishedAt;

    return [
        {
            url: absoluteUrl('/'),
            ...(latestPostDate ? { lastModified: latestPostDate } : {}),
            priority: 1.0,
        },
        ...categories.map((category) => ({
            url: absoluteUrl(categoryPath(category.slug)),
            priority: 0.7,
        })),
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
