import type { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/repository';
import { absoluteUrl, postPath } from '@/lib/site';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const posts = await getAllPosts();
    const indexablePosts = posts.filter((post) => !post.seo?.isNoindex);
    return indexablePosts.map((post) => ({
        url: absoluteUrl(postPath(post.slug)),
        lastModified: post.updatedAt || post.publishedAt,
        priority: 0.8,
    }));
}
