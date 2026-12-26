'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpLeft, Bookmark, ChevronLeft, ChevronRight, Clock3, Search, X } from 'lucide-react';
import type { Category, PostSummary } from '@/lib/types';
import { filterPosts } from '@/lib/search';
import { authorPath, CATEGORY_PAGE_SIZE, categoryPagePath, categoryPath, findCategoryBySlug, formatDate, formatNumber, getAuthorSlug, postPath, slugsMatch } from '@/lib/site';
import PostArtwork from '@/components/PostArtwork';
import PostCard from '@/components/PostCard';
import { AdBanner } from '@/components/AdBanner';

export const DEFAULT_PAGE_SIZE = CATEGORY_PAGE_SIZE;

interface ArticleCatalogProps {
    initialPosts: PostSummary[];
    categories: Category[];
    initialCategory?: string;
    home?: boolean;
    featured?: PostSummary;
    pageSize?: number;
    initialPage?: number;
    categoryPaginationSlug?: string;
    categoryCounts?: Record<string, number>;
    totalPostsCount?: number;
}

function readSavedSlugs(): string[] {
    try {
        const raw = JSON.parse(localStorage.getItem('zc_saved_posts') || '[]') as unknown;
        return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
    } catch {
        return [];
    }
}

function readPageFromUrl(fallbackPage = 1): number {
    if (typeof window === 'undefined') return fallbackPage;
    const raw = new URLSearchParams(window.location.search).get('page');
    if (raw === null) return fallbackPage;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallbackPage;
}

export function buildPaginationItems(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const items: Array<number | 'ellipsis'> = [1];
    const windowStart = Math.max(2, currentPage - 1);
    const windowEnd = Math.min(totalPages - 1, currentPage + 1);

    if (windowStart > 2) items.push('ellipsis');
    for (let page = windowStart; page <= windowEnd; page++) {
        items.push(page);
    }
    if (windowEnd < totalPages - 1) items.push('ellipsis');
    items.push(totalPages);

    return items;
}

export default function ArticleCatalog({
    initialPosts,
    categories,
    initialCategory = 'all',
    home = false,
    featured,
    pageSize = DEFAULT_PAGE_SIZE,
    initialPage = 1,
    categoryPaginationSlug,
    categoryCounts,
    totalPostsCount,
}: ArticleCatalogProps) {
    const normalizedInitialPage = Math.max(1, Math.floor(initialPage));
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState(initialCategory);
    const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(normalizedInitialPage);
    const searchId = useId();
    const catalogRef = useRef<HTMLElement>(null);
    const isInitialMount = useRef(true);

    useEffect(() => {
        setCategory(initialCategory);
    }, [initialCategory]);

    useEffect(() => {
        setCurrentPage(normalizedInitialPage);
    }, [normalizedInitialPage]);

    useEffect(() => {
        setCurrentPage(readPageFromUrl(normalizedInitialPage));

        const handlePopState = () => {
            setCurrentPage(readPageFromUrl(normalizedInitialPage));
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [normalizedInitialPage]);

    useEffect(() => {
        const sync = () => setSavedSlugs(readSavedSlugs());
        sync();

        const handleStorage = (e: StorageEvent) => {
            if (!e.key || e.key === 'zc_saved_posts') {
                sync();
            }
        };

        window.addEventListener('zc-saved-posts-changed', sync);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('zc-saved-posts-changed', sync);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement)?.tagName)) {
                event.preventDefault();
                const input = document.querySelector<HTMLInputElement>('.zc-catalog-toolbar input[type="search"]');
                input?.focus();
                input?.select();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const savedCount = useMemo(
        () => initialPosts.filter((post) => savedSlugs.includes(post.slug)).length,
        [initialPosts, savedSlugs]
    );

    const results = useMemo(() => {
        if (category === 'saved') {
            const savedPosts = initialPosts.filter((post) => savedSlugs.includes(post.slug));
            return filterPosts(savedPosts, query, 'all');
        }
        return filterPosts(initialPosts, query, category);
    }, [initialPosts, query, category, savedSlugs]);

    const safePageSize = Math.max(1, Math.floor(pageSize));
    const totalPages = Math.max(1, Math.ceil(results.length / safePageSize));
    const activePage = Math.min(Math.max(1, currentPage), totalPages);
    const startIndex = (activePage - 1) * safePageSize;
    const visiblePosts = results.slice(startIndex, startIndex + safePageSize);
    const paginationItems = useMemo(() => buildPaginationItems(activePage, totalPages), [activePage, totalPages]);

    const useCategoryPathPagination = Boolean(
        categoryPaginationSlug && !query.trim() && slugsMatch(category, categoryPaginationSlug)
    );

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }
        if (typeof window === 'undefined' || useCategoryPathPagination) return;
        const url = new URL(window.location.href);
        if (activePage <= 1) {
            url.searchParams.delete('page');
        } else {
            url.searchParams.set('page', String(activePage));
        }
        const nextUrl = `${url.pathname}${url.search}${url.hash}`;
        const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (nextUrl !== currentUrl) {
            window.history.replaceState(null, '', nextUrl);
        }
    }, [activePage, useCategoryPathPagination]);

    const categoryFor = (slug: string) => findCategoryBySlug(categories, slug);
    const featuredCategory = featured ? categoryFor(featured.category) : undefined;
    const activeCategoryObj = category !== 'all' && category !== 'saved' ? categoryFor(category) : undefined;

    const getCategoryCount = (slug: string) => {
        if (categoryCounts && typeof categoryCounts[slug] === 'number') {
            return categoryCounts[slug];
        }
        return initialPosts.filter((post) => slugsMatch(post.category, slug)).length;
    };

    const handlePageChange = (nextPage: number) => {
        const clamped = Math.min(Math.max(1, nextPage), totalPages);
        if (clamped === activePage) return;
        setCurrentPage(clamped);
        if (catalogRef.current && typeof catalogRef.current.scrollIntoView === 'function') {
            catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleCategorySelect = (nextCategory: string) => {
        setCategory(nextCategory);
        setCurrentPage(1);
    };

    const handleQueryChange = (nextQuery: string) => {
        setQuery(nextQuery);
        setCurrentPage(1);
    };

    const search = () => (
        <form role="search" className="zc-search-field" onSubmit={(event) => event.preventDefault()}>
            <Search size={18} aria-hidden="true" className="zc-search-icon" />
            <input
                id={`${searchId}-catalog`}
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                placeholder="جست‌وجو در مقالات... (کلید /)"
                aria-label="جست‌وجو در مقاله‌ها"
                autoComplete="off"
            />
            {query && (
                <button type="button" onClick={() => handleQueryChange('')} aria-label="پاک کردن جست‌وجو" className="zc-search-clear">
                    <X size={16} />
                </button>
            )}
        </form>
    );

    const showFeatured = home && !query.trim() && category === 'all' && activePage === 1 && Boolean(featured);
    const allCount = typeof totalPostsCount === 'number' ? totalPostsCount : initialPosts.length;

    return (
        <>
            {showFeatured && featured && (
                <section className="zc-featured-section" aria-label="مقاله برگزیده">
                    <article className="zc-featured">
                        <Link href={postPath(featured.slug)} className="zc-featured-art" tabIndex={-1} aria-label={featured.title}>
                            {featured.featuredImage?.url ? (
                                <img
                                    src={featured.featuredImage.url}
                                    alt={featured.featuredImage.alt || featured.title}
                                    className="zc-featured-img"
                                    loading="eager"
                                />
                            ) : (
                                <PostArtwork variant={featured.cover} className="zc-featured-artwork" />
                            )}
                        </Link>
                        <div className="zc-featured-content">
                            <div className="zc-featured-kicker">
                                <span className="zc-kicker-badge">مقاله برگزیده</span>
                                {featuredCategory && (
                                    <Link href={categoryPath(featuredCategory.slug)} className="zc-kicker-category">
                                        {featuredCategory.name}
                                    </Link>
                                )}
                                <span className="zc-kicker-reading">
                                    <Clock3 size={13} aria-hidden="true" />
                                    {formatNumber(featured.readingMinutes)} دقیقه مطالعه
                                </span>
                            </div>
                            <h2>
                                <Link href={postPath(featured.slug)}>
                                    <span>{featured.title}</span>
                                    <ArrowUpLeft size={20} aria-hidden="true" className="zc-featured-arrow" />
                                </Link>
                            </h2>
                            <p>{featured.excerpt}</p>
                            <div className="zc-featured-meta">
                                <Link href={authorPath(getAuthorSlug(featured.author))} className="zc-post-author zc-author-link">
                                    <span className="zc-author-avatar" aria-hidden="true">
                                        {featured.author.avatarUrl ? <img src={featured.author.avatarUrl} alt={featured.author.name} loading="lazy" /> : featured.author.initials}
                                    </span>
                                    <span className="zc-author-name">{featured.author.name}</span>
                                </Link>
                                <time dateTime={featured.publishedAt}>{formatDate(featured.publishedAt)}</time>
                            </div>
                        </div>
                    </article>
                </section>
            )}

            <section className="zc-catalog" id="articles" ref={catalogRef} aria-labelledby="catalog-heading">
                <div className="zc-section-heading">
                    <h2 id="catalog-heading">{home ? 'آخرین مقالات' : 'مقالات این موضوع'}</h2>
                </div>

                <div className="zc-catalog-toolbar" id="article-search">
                    {home ? (
                        <div className="zc-category-filters" role="group" aria-label="فیلتر موضوع مقاله‌ها">
                            <button
                                type="button"
                                aria-pressed={category === 'all'}
                                onClick={() => handleCategorySelect('all')}
                                className="zc-filter-pill"
                            >
                                <span>همه مقاله‌ها</span>
                                <span className="zc-filter-count">{formatNumber(allCount)}</span>
                            </button>
                            {categories.map((item) => {
                                const count = getCategoryCount(item.slug);
                                return (
                                    <button
                                        key={item.slug}
                                        type="button"
                                        aria-pressed={slugsMatch(category, item.slug)}
                                        onClick={() => handleCategorySelect(item.slug)}
                                        className="zc-filter-pill"
                                    >
                                        <span>{item.name}</span>
                                        <span className="zc-filter-count">{formatNumber(count)}</span>
                                    </button>
                                );
                            })}
                            <button
                                type="button"
                                aria-pressed={category === 'saved'}
                                onClick={() => handleCategorySelect('saved')}
                                className="zc-filter-pill"
                            >
                                <Bookmark size={13} aria-hidden="true" />
                                <span>ذخیره‌شده‌ها</span>
                                <span className="zc-filter-count">{formatNumber(savedCount)}</span>
                            </button>
                        </div>
                    ) : (
                        <nav className="zc-category-filters" aria-label="دسته‌بندی مقاله‌ها">
                            <Link href="/" className="zc-filter-pill">
                                <span>همه مقاله‌ها</span>
                                <span className="zc-filter-count">{formatNumber(allCount)}</span>
                            </Link>
                            {categories.map((item) => {
                                const isActive = slugsMatch(category, item.slug);
                                const count = getCategoryCount(item.slug);
                                return (
                                    <Link
                                        key={item.slug}
                                        href={categoryPath(item.slug)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={`zc-filter-pill${isActive ? ' zc-filter-pill-active' : ''}`}
                                    >
                                        <span>{item.name}</span>
                                        <span className="zc-filter-count">{formatNumber(count)}</span>
                                    </Link>
                                );
                            })}
                        </nav>
                    )}
                    {search()}
                </div>

                <AdBanner placement="catalog_top" categorySlug={category !== 'all' && category !== 'saved' ? category : undefined} />

                <div className="zc-results-bar">
                    <p className="zc-results-count" role="status" aria-live="polite">
                        {formatNumber(results.length)} مقاله
                        {query.trim() ? <> برای «{query.trim()}»</> : ''}
                        {category === 'saved' ? <> در ذخیره‌شده‌ها</> : activeCategoryObj ? <> در {activeCategoryObj.name}</> : ''}
                        {totalPages > 1 && results.length > 0 ? (
                            <> — صفحه {formatNumber(activePage)} از {formatNumber(totalPages)}</>
                        ) : null}
                    </p>
                    {home && activeCategoryObj && (
                        <Link href={categoryPath(activeCategoryObj.slug)} className="zc-text-link zc-category-page-link">
                            مشاهده صفحه دسته‌بندی «{activeCategoryObj.name}» <ChevronLeft size={15} aria-hidden="true" />
                        </Link>
                    )}
                </div>

                {visiblePosts.length ? (
                    <>
                        <div className="zc-post-grid">
                            {visiblePosts.map((post) => (
                                <PostCard key={post.slug} post={post} category={categoryFor(post.category)} />
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <nav className="zc-pagination" aria-label="صفحه‌بندی مقالات">
                                {useCategoryPathPagination && categoryPaginationSlug && activePage > 1 ? (
                                    <Link
                                        href={categoryPagePath(categoryPaginationSlug, activePage - 1)}
                                        className="zc-page-btn zc-page-nav"
                                        aria-label="صفحه قبلی"
                                    >
                                        <ChevronRight size={16} aria-hidden="true" />
                                        <span>قبلی</span>
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        className="zc-page-btn zc-page-nav"
                                        onClick={() => handlePageChange(activePage - 1)}
                                        disabled={activePage <= 1}
                                        aria-label="صفحه قبلی"
                                    >
                                        <ChevronRight size={16} aria-hidden="true" />
                                        <span>قبلی</span>
                                    </button>
                                )}

                                <div className="zc-page-numbers">
                                    {paginationItems.map((item, idx) =>
                                        item === 'ellipsis' ? (
                                            <span key={`ellipsis-${idx}`} className="zc-page-ellipsis" aria-hidden="true">…</span>
                                        ) : useCategoryPathPagination && categoryPaginationSlug ? (
                                            <Link
                                                key={item}
                                                href={categoryPagePath(categoryPaginationSlug, item)}
                                                className={`zc-page-btn${item === activePage ? ' zc-page-btn-active' : ''}`}
                                                aria-current={item === activePage ? 'page' : undefined}
                                                aria-label={`صفحه ${formatNumber(item)}`}
                                            >
                                                {formatNumber(item)}
                                            </Link>
                                        ) : (
                                            <button
                                                key={item}
                                                type="button"
                                                className={`zc-page-btn${item === activePage ? ' zc-page-btn-active' : ''}`}
                                                onClick={() => handlePageChange(item)}
                                                aria-current={item === activePage ? 'page' : undefined}
                                                aria-label={`صفحه ${formatNumber(item)}`}
                                            >
                                                {formatNumber(item)}
                                            </button>
                                        )
                                    )}
                                </div>

                                {useCategoryPathPagination && categoryPaginationSlug && activePage < totalPages ? (
                                    <Link
                                        href={categoryPagePath(categoryPaginationSlug, activePage + 1)}
                                        className="zc-page-btn zc-page-nav"
                                        aria-label="صفحه بعدی"
                                    >
                                        <span>بعدی</span>
                                        <ChevronLeft size={16} aria-hidden="true" />
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        className="zc-page-btn zc-page-nav"
                                        onClick={() => handlePageChange(activePage + 1)}
                                        disabled={activePage >= totalPages}
                                        aria-label="صفحه بعدی"
                                    >
                                        <span>بعدی</span>
                                        <ChevronLeft size={16} aria-hidden="true" />
                                    </button>
                                )}
                            </nav>
                        )}
                    </>
                ) : (
                    <div className="zc-empty-state">
                        {category === 'saved' && !query.trim() ? (
                            <>
                                <Bookmark size={32} aria-hidden="true" />
                                <h3>هنوز مقاله‌ای ذخیره نکرده‌اید.</h3>
                                <p>برای ذخیره کردن مقالات، روی دکمه «ذخیره» در صفحه هر مقاله کلیک کنید.</p>
                            </>
                        ) : (
                            <>
                                <Search size={32} aria-hidden="true" />
                                <h3>مقاله‌ای پیدا نشد</h3>
                                <p>عبارت دیگری را جست‌وجو کنید یا فیلتر دسته‌بندی را تغییر دهید.</p>
                            </>
                        )}
                        <button
                            type="button"
                            className="zc-button"
                            onClick={() => {
                                setQuery('');
                                setCurrentPage(1);
                                if (home) {
                                    setCategory('all');
                                }
                            }}
                        >
                            {home ? 'پاک کردن جست‌وجو و فیلترها' : 'پاک کردن جست‌وجو'} <X size={15} aria-hidden="true" />
                        </button>
                    </div>
                )}

                <AdBanner placement="catalog_bottom" categorySlug={category !== 'all' && category !== 'saved' ? category : undefined} />
            </section>
        </>
    );
}
