import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { getCategories, getPostsByCategory } from '@/lib/repository';
import { absoluteUrl, categoryPath, formatNumber } from '@/lib/site';
import ArticleCatalog from '@/components/ArticleCatalog';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
    const categories = await getCategories();
    const seen = new Set<string>();
    const params: { slug: string }[] = [];
    for (const cat of categories) {
        if (!cat.slug) continue;
        const decoded = decodeURIComponent(cat.slug);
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
    const categories = await getCategories();
    const category = categories.find((item) => item.slug === decodedSlug || item.slug === slug || encodeURIComponent(item.slug) === slug);
    if (!category) notFound();
    return {
        title: category.name,
        description: category.description,
        alternates: { canonical: absoluteUrl(categoryPath(category.slug)) },
        robots: { index: false, follow: true },
        openGraph: {
            title: `${category.name} | وبلاگ زبراکد`,
            description: category.description,
            url: absoluteUrl(categoryPath(category.slug)),
            locale: 'fa_IR',
            type: 'website',
        },
    };
}

export default async function CategoryPage({ params }: Props) {
    const { slug } = await params;
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {}
    const categories = await getCategories();
    const category = categories.find((item) => item.slug === decodedSlug || item.slug === slug || encodeURIComponent(item.slug) === slug);
    if (!category) notFound();
    const posts = await getPostsByCategory(category.slug);

    return (
        <div className="zc-container zc-category-page">
            <header className="zc-category-header">
                <div className="zc-category-header-info">
                    <nav className="zc-breadcrumb" aria-label="مسیر صفحه">
                        <Link href="/">وبلاگ</Link>
                        <ChevronLeft size={14} aria-hidden="true" />
                        <span aria-current="page">{category.name}</span>
                    </nav>
                    <div className="zc-category-title-wrap">
                        <span className="zc-category-emblem" aria-hidden="true">{category.symbol}</span>
                        <h1>{category.name}</h1>
                    </div>
                    {category.description && <p>{category.description}</p>}
                </div>
                <span className="zc-category-count-badge">
                    {formatNumber(posts.length)} مقاله
                </span>
            </header>
            <ArticleCatalog initialPosts={posts} categories={categories} initialCategory={category.slug} />
            <div className="zc-category-return">
                <Link href="/" className="zc-text-link">
                    دیدن همه موضوعات و مقاله‌ها <ChevronLeft size={16} aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
