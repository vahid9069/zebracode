import Link from 'next/link';
import { ArrowUpLeft, Clock3 } from 'lucide-react';
import type { Category, PostSummary } from '@/lib/types';
import { authorPath, categoryPath, formatDate, formatNumber, getAuthorSlug, postPath } from '@/lib/site';
import PostArtwork from '@/components/PostArtwork';

const kinds = { guide: 'راهنمای کاربردی', concept: 'مفهوم به زبان ساده', comparison: 'مقایسه و انتخاب' };

export default function PostCard({ post, category }: { post: PostSummary; category?: Category }) {
    return (
        <article className="zc-post-card group">
            <Link href={postPath(post.slug)} className="zc-post-cover" tabIndex={-1} aria-label={post.title}>
                {post.featuredImage?.url ? (
                    <img
                        src={post.featuredImage.url}
                        alt={post.featuredImage.alt || post.title}
                        className="zc-post-img"
                        loading="lazy"
                    />
                ) : (
                    <PostArtwork variant={post.cover} className="zc-post-artwork" />
                )}
            </Link>
            <div className="zc-post-body">
                <div className="zc-post-labels">
                    {category ? (
                        <Link href={categoryPath(category.slug)} className="zc-category-pill">
                            {category.name}
                        </Link>
                    ) : (
                        <span className="zc-category-pill">{kinds[post.kind]}</span>
                    )}
                    <span className="zc-post-reading">
                        <Clock3 size={12} aria-hidden="true" />
                        {formatNumber(post.readingMinutes)} دقیقه مطالعه
                    </span>
                </div>
                <h3>
                    <Link href={postPath(post.slug)}>
                        <span>{post.title}</span>
                        <ArrowUpLeft size={16} aria-hidden="true" className="zc-card-arrow" />
                    </Link>
                </h3>
                <p>{post.excerpt}</p>
                <div className="zc-post-meta">
                    <Link href={authorPath(getAuthorSlug(post.author))} className="zc-post-author zc-author-link">
                        <span className="zc-author-avatar" aria-hidden="true">
                            {post.author.avatarUrl ? <img src={post.author.avatarUrl} alt={post.author.name} loading="lazy" /> : post.author.initials}
                        </span>
                        <span className="zc-author-name">{post.author.name}</span>
                    </Link>
                    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                </div>
            </div>
        </article>
    );
}
