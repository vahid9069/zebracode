'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

interface ArticleEngagementContextValue {
    views: number;
    likes: number;
    liked: boolean;
    saved: boolean;
    commentCount: number;
    handleLike: () => Promise<void>;
    handleBookmark: () => void;
}

const DEFAULT_CONTEXT: ArticleEngagementContextValue = {
    views: 0,
    likes: 0,
    liked: false,
    saved: false,
    commentCount: 0,
    handleLike: async () => {},
    handleBookmark: () => {},
};

const ArticleEngagementContext = createContext<ArticleEngagementContextValue>(DEFAULT_CONTEXT);

interface ArticleEngagementProviderProps {
    slug: string;
    initialViews?: number;
    initialLikes?: number;
    commentCount?: number;
    apiBaseUrl?: string;
    children: ReactNode;
}

export function ArticleEngagementProvider({
    slug,
    initialViews = 0,
    initialLikes = 0,
    commentCount = 0,
    apiBaseUrl,
    children,
}: ArticleEngagementProviderProps) {
    const [views, setViews] = useState(initialViews);
    const [likes, setLikes] = useState(initialLikes);
    const [liked, setLiked] = useState(false);
    const [saved, setSaved] = useState(false);
    const viewTrackedSlugRef = useRef<string | null>(null);

    useEffect(() => {
        setViews(initialViews);
        setLikes(initialLikes);
    }, [initialViews, initialLikes, slug]);

    useEffect(() => {
        const syncFromStorage = () => {
            try {
                const likedSet = JSON.parse(localStorage.getItem('zc_liked_posts') || '[]') as string[];
                setLiked(Array.isArray(likedSet) && likedSet.includes(slug));
                const savedSet = JSON.parse(localStorage.getItem('zc_saved_posts') || '[]') as string[];
                setSaved(Array.isArray(savedSet) && savedSet.includes(slug));
            } catch {}
        };

        syncFromStorage();

        const handleStorage = (e: StorageEvent) => {
            if (!e.key || e.key === 'zc_saved_posts' || e.key === 'zc_liked_posts') {
                syncFromStorage();
            }
        };

        window.addEventListener('zc-saved-posts-changed', syncFromStorage);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('zc-saved-posts-changed', syncFromStorage);
            window.removeEventListener('storage', handleStorage);
        };
    }, [slug]);

    useEffect(() => {
        if (!apiBaseUrl || !slug || viewTrackedSlugRef.current === slug) return;
        viewTrackedSlugRef.current = slug;
        const controller = new AbortController();
        fetch(`${apiBaseUrl.replace(/\/$/, '')}/engagement`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'view', slug }),
            signal: controller.signal,
        })
            .then((r) => (r.ok ? r.json() : null))
            .then((data: { success?: boolean; views?: number; likes?: number } | null) => {
                if (data?.success) {
                    if (typeof data.views === 'number') setViews(data.views);
                    if (typeof data.likes === 'number') setLikes(data.likes);
                }
            })
            .catch(() => {});
        return () => controller.abort();
    }, [apiBaseUrl, slug]);

    const handleLike = useCallback(async () => {
        if (liked) return;
        setLiked(true);
        setLikes((v) => v + 1);
        try {
            const existing = JSON.parse(localStorage.getItem('zc_liked_posts') || '[]') as string[];
            const next = Array.isArray(existing) ? Array.from(new Set([...existing, slug])) : [slug];
            localStorage.setItem('zc_liked_posts', JSON.stringify(next));
        } catch {}

        if (apiBaseUrl) {
            try {
                const res = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/engagement`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'like_post', slug }),
                });
                const data = (await res.json()) as { success?: boolean; likes?: number };
                if (data?.success && typeof data.likes === 'number') {
                    setLikes(data.likes);
                }
            } catch {}
        }
    }, [apiBaseUrl, liked, slug]);

    const handleBookmark = useCallback(() => {
        const nextSaved = !saved;
        setSaved(nextSaved);
        try {
            const existing = JSON.parse(localStorage.getItem('zc_saved_posts') || '[]') as string[];
            const arr = Array.isArray(existing) ? existing : [];
            const next = nextSaved ? Array.from(new Set([...arr, slug])) : arr.filter((s) => s !== slug);
            localStorage.setItem('zc_saved_posts', JSON.stringify(next));
            window.dispatchEvent(new Event('zc-saved-posts-changed'));
        } catch {}
    }, [saved, slug]);

    const value = useMemo<ArticleEngagementContextValue>(
        () => ({
            views,
            likes,
            liked,
            saved,
            commentCount,
            handleLike,
            handleBookmark,
        }),
        [views, likes, liked, saved, commentCount, handleLike, handleBookmark]
    );

    return (
        <ArticleEngagementContext.Provider value={value}>
            {children}
        </ArticleEngagementContext.Provider>
    );
}

export function useArticleEngagement(): ArticleEngagementContextValue {
    return useContext(ArticleEngagementContext);
}
