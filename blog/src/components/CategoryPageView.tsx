import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import type { Category, PostSummary } from '@/lib/types';
import { absoluteUrl, CATEGORY_PAGE_SIZE, categoryPagePath, categoryPath, formatNumber, site, slugsMatch } from '@/lib/site';
import ArticleCatalog from '@/components/ArticleCatalog';

export function buildCategoryMetadata(category: Category, page = 1): Metadata {
    const safePage = Math.max(1, Math.floor(page));
    const isPaginated = safePage > 1;
    const pageLabel = `صفحه ${formatNumber(safePage)}`;
    const title = isPaginated ? `${category.name} — ${pageLabel}` : category.name;
    const description = isPaginated
        ? (category.description
            ? `${category.description} — ${pageLabel}`
            : `${pageLabel} از مقالات دسته‌بندی ${category.name} در وبلاگ زبراکد.`)
        : category.description;
    const url = absoluteUrl(categoryPagePath(category.slug, safePage));

    return {
        title,
        description,
        alternates: { canonical: url },
        robots: { index: site.indexable, follow: true },
        openGraph: {
            title: `${title} | وبلاگ زبراکد`,
            description,
            url,
            locale: 'fa_IR',
            type: 'website',
        },
    };
}

interface CategoryPageViewProps {
    category: Category;
    categories: Category[];
    allPosts: PostSummary[];
    page?: number;
}

export default function CategoryPageView({ category, categories, allPosts, page = 1 }: CategoryPageViewProps) {
    const safePage = Math.max(1, Math.floor(page));
    const isFirstPage = safePage === 1;
    const posts = allPosts.filter((post) => slugsMatch(post.category, category.slug));
    const categoryCounts: Record<string, number> = {};
    for (const cat of categories) {
        categoryCounts[cat.slug] = allPosts.filter((post) => slugsMatch(post.category, cat.slug)).length;
    }

    return (
        <div className="zc-container zc-category-page">
            <header className="zc-category-header">
                <div className="zc-category-header-info">
                    <nav className="zc-breadcrumb" aria-label="مسیر صفحه">
                        <Link href="/">وبلاگ</Link>
                        <ChevronLeft size={14} aria-hidden="true" />
                        {isFirstPage ? (
                            <span aria-current="page">{category.name}</span>
                        ) : (
                            <>
                                <Link href={categoryPath(category.slug)}>{category.name}</Link>
                                <ChevronLeft size={14} aria-hidden="true" />
                                <span aria-current="page">صفحه {formatNumber(safePage)}</span>
                            </>
                        )}
                    </nav>
                    <div className="zc-category-title-wrap">
                        <span className="zc-category-emblem" aria-hidden="true">{category.symbol}</span>
                        <h1>{isFirstPage ? category.name : `${category.name} — صفحه ${formatNumber(safePage)}`}</h1>
                    </div>
                    {isFirstPage && category.description && <p>{category.description}</p>}
                </div>
                <span className="zc-category-count-badge">
                    {formatNumber(posts.length)} مقاله
                </span>
            </header>
            <ArticleCatalog
                initialPosts={posts}
                categories={categories}
                initialCategory={category.slug}
                initialPage={safePage}
                pageSize={CATEGORY_PAGE_SIZE}
                categoryPaginationSlug={category.slug}
                categoryCounts={categoryCounts}
                totalPostsCount={allPosts.length}
            />
            <div className="zc-category-return">
                <Link href="/" className="zc-text-link">
                    دیدن همه موضوعات و مقاله‌ها <ChevronLeft size={16} aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
