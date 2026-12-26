'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { syncQuerySeoTags } from '@/lib/seo';

/**
 * Keeps `<meta name="robots">` and `<link rel="canonical">` synchronized across
 * hydration and client-side SPA navigations for search/filter/sort query URLs
 * (`?q=`, `?s=`, `?sort=`, `?filter=`).
 */
export default function QueryRobotsGuard() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const searchKey = searchParams.toString();

    useEffect(() => {
        const apply = () => {
            syncQuerySeoTags(document, window.location.pathname, window.location.search);
        };

        apply();
        window.addEventListener('popstate', apply);
        return () => window.removeEventListener('popstate', apply);
    }, [pathname, searchKey]);

    return null;
}
