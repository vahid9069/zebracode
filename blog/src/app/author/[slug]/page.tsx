import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ExternalLink, FileText } from 'lucide-react';
import { getAuthors, getCategories, getPostsByAuthor } from '@/lib/repository';
import { absoluteUrl, authorPath, findAuthorBySlug, findCategoryBySlug, formatNumber, site } from '@/lib/site';
import PostCard from '@/components/PostCard';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
    const authors = await getAuthors();
    const seen = new Set<string>();
    const params: { slug: string }[] = [];

    for (const author of authors) {
        if (!author.slug) continue;
        const decoded = decodeURIComponent(author.slug);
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {}

    const authors = await getAuthors();
    const author = findAuthorBySlug(authors, decodedSlug) || findAuthorBySlug(authors, slug);
    if (!author) notFound();

    const url = absoluteUrl(authorPath(author.slug));
    const description = author.bio || `مقالات و راهنماهای نوشته‌شده توسط ${author.name} در وبلاگ زبراکد.`;

    return {
        title: `${author.name} | نویسنده`,
        description,
        alternates: { canonical: url },
        robots: { index: site.indexable, follow: true },
        openGraph: {
            title: `${author.name} | وبلاگ زبراکد`,
            description,
            url,
            locale: 'fa_IR',
            type: 'profile',
            ...(author.avatarUrl ? { images: [{ url: author.avatarUrl, alt: author.name }] } : {}),
        },
    };
}

export default async function AuthorPage({ params }: Props) {
    const { slug } = await params;
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {}

    const [authors, categories] = await Promise.all([getAuthors(), getCategories()]);
    const author = findAuthorBySlug(authors, decodedSlug) || findAuthorBySlug(authors, slug);
    if (!author) notFound();

    const posts = await getPostsByAuthor(author.slug);
    const url = absoluteUrl(authorPath(author.slug));
    const isEditorial = author.slug === 'zebracode-editorial';

    const structuredData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'ProfilePage',
                '@id': `${url}#profile`,
                url,
                name: `${author.name} | وبلاگ زبراکد`,
                inLanguage: 'fa-IR',
                mainEntity: {
                    '@type': isEditorial ? 'Organization' : 'Person',
                    '@id': `${url}#author`,
                    name: author.name,
                    description: author.bio,
                    url,
                    ...(!isEditorial && author.role ? { jobTitle: author.role } : {}),
                    ...(author.avatarUrl ? { image: author.avatarUrl } : {}),
                    ...(author.website ? { sameAs: [author.website] } : {}),
                },
            },
            {
                '@type': 'BreadcrumbList',
                '@id': `${url}#breadcrumb`,
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'وبلاگ', item: absoluteUrl('/') },
                    { '@type': 'ListItem', position: 2, name: author.name, item: url },
                ],
            },
        ],
    };

    return (
        <div className="zc-container zc-author-page">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />

            <nav className="zc-breadcrumb" aria-label="مسیر صفحه" style={{ paddingTop: '24px' }}>
                <Link href="/">وبلاگ</Link>
                <ChevronLeft size={14} aria-hidden="true" />
                <span aria-current="page">{author.name}</span>
            </nav>

            <header className="zc-author-profile-card">
                <div className="zc-author-profile-main">
                    <span className="zc-author-profile-avatar" aria-hidden="true">
                        {author.avatarUrl ? (
                            <img src={author.avatarUrl} alt={author.name} loading="eager" />
                        ) : (
                            author.initials
                        )}
                    </span>
                    <div className="zc-author-profile-copy">
                        <div className="zc-author-profile-heading">
                            <h1>{author.name}</h1>
                            {author.role && <span className="zc-author-role-badge">{author.role}</span>}
                        </div>
                        {author.bio && <p className="zc-author-profile-bio">{author.bio}</p>}
                        {author.website && (
                            <a
                                href={author.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="zc-author-website-link"
                            >
                                <span>وب‌سایت / پروفایل</span>
                                <ExternalLink size={13} aria-hidden="true" />
                            </a>
                        )}
                    </div>
                </div>
                <span className="zc-category-count-badge">
                    <FileText size={14} aria-hidden="true" style={{ marginLeft: '6px' }} />
                    {formatNumber(posts.length)} مقاله
                </span>
            </header>

            <section aria-label={`مقالات ${author.name}`}>
                <div className="zc-post-grid">
                    {posts.map((post) => (
                        <PostCard
                            key={post.slug}
                            post={post}
                            category={findCategoryBySlug(categories, post.category)}
                        />
                    ))}
                </div>
            </section>

            <div className="zc-category-return">
                <Link href="/" className="zc-text-link">
                    دیدن همه موضوعات و مقاله‌ها <ChevronLeft size={16} aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
