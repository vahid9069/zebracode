import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticleReader from '@/components/ArticleReader';
import { getAllPosts, getCategories, getPostBySlug, getPostSummaries, getRelatedPosts } from '@/lib/repository';
import { absoluteUrl, authorPath, categoryPath, findCategoryBySlug, getAuthorSlug, postPath, site } from '@/lib/site';
import type { ArticleBlock } from '@/lib/types';

interface ArticlePageProps {
    params: Promise<{ slug: string }>;
}

const RESERVED_SLUGS = new Set(['author', 'category', 'preview', 'search', 'tag']);

export const dynamicParams = false;

export async function generateStaticParams() {
    const posts = await getAllPosts();
    const seen = new Set<string>();
    const params: { slug: string }[] = [];
    for (const post of posts) {
        if (!post.slug) continue;
        const decoded = decodeURIComponent(post.slug);
        if (RESERVED_SLUGS.has(decoded.toLowerCase())) continue;
        if (!seen.has(decoded)) {
            seen.add(decoded);
            params.push({ slug: decoded });
        }
        const encoded = encodeURIComponent(decoded);
        if (encoded !== decoded && !seen.has(encoded)) {
            seen.add(encoded);
            params.push({ slug: encoded });
        }
    }
    return params;
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
    const { slug } = await params;
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {}
    const post = (await getPostBySlug(decodedSlug)) || (await getPostBySlug(slug));
    if (!post) notFound();
    const rawCanonical = post.seo?.canonicalUrl;
    const url = rawCanonical && !rawCanonical.includes('/blog-admin/')
        ? rawCanonical
        : absoluteUrl(postPath(post.slug));
    const title = post.seo?.title || post.title;
    const description = post.seo?.description ?? post.metaDescription ?? post.excerpt;
    const ogTitle = post.seo?.ogTitle || title;
    const ogDescription = post.seo?.ogDescription || description;
    const ogImage = post.seo?.ogImage || post.featuredImage?.url;
    const twitterTitle = post.seo?.twitterTitle || ogTitle;
    const twitterDescription = post.seo?.twitterDescription || ogDescription;
    const twitterImage = post.seo?.twitterImage || ogImage;

    const isNoindex = Boolean(post.seo?.isNoindex);
    const isNofollow = Boolean(post.seo?.isNofollow);

    const authorSlug = getAuthorSlug(post.author);
    const authorUrl = absoluteUrl(authorPath(authorSlug));

    return {
        title,
        description,
        alternates: { canonical: url },
        authors: [{ name: post.author.name, url: authorUrl }],
        keywords: post.seo?.focusKeyword ? [post.seo.focusKeyword, ...post.tags] : post.tags,
        robots: {
            index: site.indexable && !isNoindex,
            follow: !isNofollow,
        },
        openGraph: {
            type: 'article',
            locale: 'fa_IR',
            siteName: site.name,
            title: ogTitle,
            description: ogDescription,
            url,
            publishedTime: post.publishedAt,
            modifiedTime: post.updatedAt ?? post.publishedAt,
            authors: [post.author.name],
            tags: post.tags,
            ...(ogImage ? {
                images: [
                    {
                        url: ogImage,
                        width: post.featuredImage?.width ?? 1200,
                        height: post.featuredImage?.height ?? 630,
                        alt: post.featuredImage?.alt ?? ogTitle,
                    },
                ],
            } : {}),
        },
        twitter: {
            card: ogImage ? 'summary_large_image' : 'summary',
            title: twitterTitle,
            description: twitterDescription,
            ...(twitterImage ? { images: [twitterImage] } : {}),
        },
    };
}

function blockText(block: ArticleBlock): string {
    switch (block.type) {
        case 'paragraph': return block.text;
        case 'heading': return block.title;
        case 'list': return block.items.join('\n');
        case 'code': return [block.caption, block.code].filter(Boolean).join('\n');
        case 'callout': return `${block.title}\n${block.text}`;
        case 'table': return [block.headers, ...block.rows].map((row) => row.join(' | ')).join('\n');
        case 'image': return block.caption ? `${block.alt} ${block.caption}` : block.alt;
    }
}

export default async function ArticlePage({ params }: ArticlePageProps) {
    const { slug } = await params;
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {}
    const post = (await getPostBySlug(decodedSlug)) || (await getPostBySlug(slug));
    if (!post) notFound();
    const [categories, related, allSummaries] = await Promise.all([
        getCategories(),
        getRelatedPosts(post, 3),
        getPostSummaries(),
    ]);
    const currentIdx = allSummaries.findIndex((item) => item.slug === post.slug);
    const nextPost = currentIdx > 0 ? allSummaries[currentIdx - 1] : undefined;
    const prevPost = currentIdx >= 0 && currentIdx < allSummaries.length - 1 ? allSummaries[currentIdx + 1] : undefined;
    const category = findCategoryBySlug(categories, post.category);
    const url = absoluteUrl(postPath(post.slug));
    const breadcrumbItems = [
        { name: 'وبلاگ', item: absoluteUrl('/') },
        ...(category ? [{ name: category.name, item: absoluteUrl(categoryPath(category.slug)) }] : []),
        { name: post.title, item: url },
    ];
    const authorSlug = getAuthorSlug(post.author);
    const authorUrl = absoluteUrl(authorPath(authorSlug));
    const isEditorial = authorSlug === 'zebracode-editorial';
    const structuredData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BlogPosting',
                '@id': `${url}#article`,
                url,
                mainEntityOfPage: { '@type': 'WebPage', '@id': url },
                headline: post.title,
                description: post.excerpt,
                inLanguage: 'fa-IR',
                datePublished: post.publishedAt,
                dateModified: post.updatedAt ?? post.publishedAt,
                ...(post.featuredImage?.url || post.seo?.ogImage ? {
                    image: [post.featuredImage?.url || post.seo?.ogImage],
                } : {}),
                author: {
                    '@type': isEditorial ? 'Organization' : 'Person',
                    name: post.author.name,
                    description: post.author.bio,
                    url: authorUrl,
                },
                publisher: { '@type': 'Organization', name: site.name, url: absoluteUrl('/') },
                ...(category ? { articleSection: category.name } : {}),
                keywords: post.tags.join('، '),
                speakable: {
                    '@type': 'SpeakableSpecification',
                    cssSelector: ['#article-title', '.article-deck', '.article-callout'],
                },
                articleBody: post.blocks.map(blockText).join('\n\n'),
                ...(post.comments && post.comments.length > 0 ? { commentCount: post.comments.length } : {}),
                ...(post.audioUrl || post.reviewAudioUrl
                    ? {
                        audio: [
                            ...(post.audioUrl
                                ? [{ '@type': 'AudioObject', name: `خلاصه صوتی: ${post.title}`, contentUrl: post.audioUrl }]
                                : []),
                            ...(post.reviewAudioUrl
                                ? [{ '@type': 'AudioObject', name: `نقد و بررسی عمیق: ${post.title}`, contentUrl: post.reviewAudioUrl }]
                                : []),
                        ],
                    }
                    : {}),
            },
            {
                '@type': 'BreadcrumbList',
                '@id': `${url}#breadcrumb`,
                itemListElement: breadcrumbItems.map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
            },
            ...(post.faq.length > 0 ? [{
                '@type': 'FAQPage',
                '@id': `${url}#reading-faq`,
                mainEntity: post.faq.map((item) => ({
                    '@type': 'Question',
                    name: item.question,
                    acceptedAnswer: { '@type': 'Answer', text: item.answer },
                })),
            }] : []),
        ],
    };

    const commentsApiBase =
        process.env.NEXT_PUBLIC_WORDPRESS_BLOG_API_URL?.trim() ||
        process.env.WORDPRESS_BLOG_API_URL?.trim() ||
        'https://test.zebracode.ir/blog-admin/wp-json/omni-ai/v1';

    return (
        <>
            <ArticleReader
                post={post}
                categories={categories}
                related={related}
                commentsApiBase={commentsApiBase}
                prevPost={prevPost}
                nextPost={nextPost}
            />
            <script type="application/ld+json">{JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>
        </>
    );
}
