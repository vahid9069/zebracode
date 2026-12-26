import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategories, getPostSummaries } from '@/lib/repository';
import { CATEGORY_PAGE_SIZE, findCategoryBySlug, slugsMatch } from '@/lib/site';
import CategoryPageView, { buildCategoryMetadata } from '@/components/CategoryPageView';

type Props = { params: Promise<{ segments: string[] }> };

export const dynamicParams = false;

export async function generateStaticParams() {
    const [categories, allPosts] = await Promise.all([getCategories(), getPostSummaries()]);
    const seen = new Set<string>();
    const params: { segments: string[] }[] = [];

    const addSegments = (segments: string[]) => {
        const key = segments.join('::');
        if (!seen.has(key)) {
            seen.add(key);
            params.push({ segments });
        }
    };

    for (const cat of categories) {
        if (!cat.slug) continue;
        const decoded = decodeURIComponent(cat.slug);
        const encoded = encodeURIComponent(decoded);
        const slugVariants = encoded !== decoded ? [decoded, encoded] : [decoded];

        for (const slugVariant of slugVariants) {
            addSegments([slugVariant]);
        }

        const count = allPosts.filter((post) => slugsMatch(post.category, cat.slug)).length;
        const totalPages = Math.ceil(count / CATEGORY_PAGE_SIZE);
        for (let pageNum = 2; pageNum <= totalPages; pageNum++) {
            for (const slugVariant of slugVariants) {
                addSegments([slugVariant, 'page', String(pageNum)]);
            }
        }
    }

    return params;
}

function parseCategorySegments(segments: string[]): { slug: string; page: number } | null {
    if (segments.length === 1) {
        return { slug: segments[0], page: 1 };
    }
    if (segments.length === 3 && segments[1] === 'page' && /^\d+$/.test(segments[2])) {
        const parsedPage = Number.parseInt(segments[2], 10);
        if (Number.isFinite(parsedPage) && parsedPage >= 2) {
            return { slug: segments[0], page: parsedPage };
        }
    }
    return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { segments } = await params;
    const parsed = parseCategorySegments(segments);
    if (!parsed) notFound();

    let decodedSlug = parsed.slug;
    try {
        decodedSlug = decodeURIComponent(parsed.slug);
    } catch {}

    const [categories, allPosts] = await Promise.all([getCategories(), getPostSummaries()]);
    const category = findCategoryBySlug(categories, decodedSlug) || findCategoryBySlug(categories, parsed.slug);
    if (!category) notFound();

    if (parsed.page >= 2) {
        const postsCount = allPosts.filter((post) => slugsMatch(post.category, category.slug)).length;
        const totalPages = Math.max(1, Math.ceil(postsCount / CATEGORY_PAGE_SIZE));
        if (parsed.page > totalPages) notFound();
    }

    return buildCategoryMetadata(category, parsed.page);
}

export default async function CategoryPage({ params }: Props) {
    const { segments } = await params;
    const parsed = parseCategorySegments(segments);
    if (!parsed) notFound();

    let decodedSlug = parsed.slug;
    try {
        decodedSlug = decodeURIComponent(parsed.slug);
    } catch {}

    const [categories, allPosts] = await Promise.all([getCategories(), getPostSummaries()]);
    const category = findCategoryBySlug(categories, decodedSlug) || findCategoryBySlug(categories, parsed.slug);
    if (!category) notFound();

    if (parsed.page >= 2) {
        const postsCount = allPosts.filter((post) => slugsMatch(post.category, category.slug)).length;
        const totalPages = Math.max(1, Math.ceil(postsCount / CATEGORY_PAGE_SIZE));
        if (parsed.page > totalPages) notFound();
    }

    return <CategoryPageView category={category} categories={categories} allPosts={allPosts} page={parsed.page} />;
}
