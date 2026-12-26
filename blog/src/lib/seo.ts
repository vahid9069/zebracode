import { BLOG_BASE_PATH } from '@/lib/site';

export const NOINDEX_QUERY_PARAMS = ['q', 's', 'sort', 'filter'] as const;

const NOINDEX_QUERY_PARAM_SET = new Set<string>(NOINDEX_QUERY_PARAMS);

/**
 * Returns true when the URL query string contains search, sort, or filter
 * parameters (?q=, ?s=, ?sort=, ?filter=) that must be marked `noindex, follow`.
 */
export function hasNoindexQueryParams(search: string): boolean {
    if (!search) return false;
    const raw = search.startsWith('?') ? search.slice(1) : search;
    if (!raw) return false;
    const params = new URLSearchParams(raw);
    for (const key of params.keys()) {
        if (NOINDEX_QUERY_PARAM_SET.has(key.trim().toLowerCase())) {
            return true;
        }
    }
    return false;
}

/**
 * Returns true for routes that are inherently `noindex` (such as `/author/*` and `/preview/*`)
 * so SPA restoration after leaving a parameterized URL never strips their `noindex` directive.
 */
export function isInherentlyNoindexPath(pathname: string): boolean {
    let normalized = pathname.trim();
    if (BLOG_BASE_PATH && normalized.startsWith(BLOG_BASE_PATH)) {
        normalized = normalized.slice(BLOG_BASE_PATH.length) || '/';
    }
    if (!normalized.startsWith('/')) {
        normalized = `/${normalized}`;
    }
    const lower = normalized.toLowerCase();
    return (
        lower === '/author' ||
        lower.startsWith('/author/') ||
        lower === '/preview' ||
        lower.startsWith('/preview/')
    );
}

/**
 * Synchronizes `<meta name="robots">` and `<link rel="canonical">` in `doc.head`
 * for parameterized search/sort/filter URLs without creating duplicate tags or
 * breaking SPA navigation back to indexable or inherently-noindex routes.
 */
export function syncQuerySeoTags(doc: Document, pathname: string, search: string): void {
    const head = doc.head;
    const dataset = doc.documentElement.dataset;
    const shouldNoindex = hasNoindexQueryParams(search);
    const robotsMetas = Array.from(head.querySelectorAll<HTMLMetaElement>('meta[name="robots" i]'));

    if (shouldNoindex) {
        let primaryMeta = robotsMetas[0];
        // Remove any duplicate <meta name="robots"> tags so only one exists.
        for (let i = 1; i < robotsMetas.length; i++) {
            robotsMetas[i].remove();
        }

        if (primaryMeta) {
            if (primaryMeta.getAttribute('data-zc-query-noindex') !== '1') {
                dataset.zcOrigRobots = primaryMeta.getAttribute('content') ?? '';
                dataset.zcOrigRobotsCreated = '0';
                dataset.zcOrigRobotsPath = pathname;
            }
            primaryMeta.setAttribute('content', 'noindex, follow');
            primaryMeta.setAttribute('data-zc-query-noindex', '1');
        } else {
            primaryMeta = doc.createElement('meta');
            primaryMeta.setAttribute('name', 'robots');
            primaryMeta.setAttribute('content', 'noindex, follow');
            primaryMeta.setAttribute('data-zc-query-noindex', '1');
            head.appendChild(primaryMeta);
            dataset.zcOrigRobots = '';
            dataset.zcOrigRobotsCreated = '1';
            dataset.zcOrigRobotsPath = pathname;
        }

        // Remove canonical while query-param noindex is active to avoid conflicting noindex + canonical signals.
        const canonicalLinks = Array.from(head.querySelectorAll<HTMLLinkElement>('link[rel="canonical" i]'));
        if (canonicalLinks.length > 0) {
            const firstHref = canonicalLinks[0].getAttribute('href');
            if (firstHref && (dataset.zcOrigCanonicalPath !== pathname || !dataset.zcOrigCanonical)) {
                dataset.zcOrigCanonical = firstHref;
                dataset.zcOrigCanonicalPath = pathname;
            }
            for (const link of canonicalLinks) {
                link.remove();
            }
        }

        dataset.zcQueryNoindexActive = '1';
        return;
    }

    const wasActive =
        dataset.zcQueryNoindexActive === '1' ||
        robotsMetas.some((meta) => meta.getAttribute('data-zc-query-noindex') === '1');

    if (!wasActive) return;

    const taggedMetas = robotsMetas.filter((meta) => meta.getAttribute('data-zc-query-noindex') === '1');
    const untaggedMetas = robotsMetas.filter((meta) => meta.getAttribute('data-zc-query-noindex') !== '1');

    if (untaggedMetas.length > 0) {
        // Next.js mounted a fresh robots tag for the destination route; drop any stale tagged copy.
        for (const tagged of taggedMetas) {
            tagged.remove();
        }
    } else if (taggedMetas.length > 0) {
        const primary = taggedMetas[0];
        for (let i = 1; i < taggedMetas.length; i++) {
            taggedMetas[i].remove();
        }
        primary.removeAttribute('data-zc-query-noindex');

        if (dataset.zcOrigRobotsCreated === '1') {
            if (!isInherentlyNoindexPath(pathname)) {
                primary.remove();
            }
        } else if (!isInherentlyNoindexPath(pathname)) {
            const restored = dataset.zcOrigRobots || 'index, follow';
            primary.setAttribute('content', restored);
        }
    }

    // Restore canonical when returning to the same clean pathname if Next.js has not re-inserted one.
    if (
        dataset.zcOrigCanonical &&
        dataset.zcOrigCanonicalPath === pathname &&
        !head.querySelector('link[rel="canonical" i]')
    ) {
        const canonical = doc.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        canonical.setAttribute('href', dataset.zcOrigCanonical);
        head.appendChild(canonical);
    }

    delete dataset.zcQueryNoindexActive;
    delete dataset.zcOrigRobots;
    delete dataset.zcOrigRobotsCreated;
    delete dataset.zcOrigRobotsPath;
    delete dataset.zcOrigCanonical;
    delete dataset.zcOrigCanonicalPath;
}

/**
 * Synchronous pre-hydration inline script placed in <head> so crawlers and
 * browsers immediately see `noindex, follow` (without duplicate robots tags or
 * a conflicting canonical tag) on static-exported pages when visited with
 * search/sort/filter query parameters.
 */
export const NOINDEX_QUERY_INLINE_SCRIPT = `(function(){try{var p=new URLSearchParams(window.location.search),hit=false;for(var k of p.keys()){var n=k.trim().toLowerCase();if(n==='q'||n==='s'||n==='sort'||n==='filter'){hit=true;break;}}if(!hit)return;var h=document.head,d=document.documentElement.dataset,pn=window.location.pathname;var ms=h.querySelectorAll('meta[name="robots" i]');for(var i=1;i<ms.length;i++)ms[i].remove();var m=ms[0];if(m){if(m.getAttribute('data-zc-query-noindex')!=='1'){d.zcOrigRobots=m.getAttribute('content')||'';d.zcOrigRobotsCreated='0';d.zcOrigRobotsPath=pn;}m.setAttribute('content','noindex, follow');m.setAttribute('data-zc-query-noindex','1');}else{m=document.createElement('meta');m.setAttribute('name','robots');m.setAttribute('content','noindex, follow');m.setAttribute('data-zc-query-noindex','1');h.appendChild(m);d.zcOrigRobots='';d.zcOrigRobotsCreated='1';d.zcOrigRobotsPath=pn;}var cs=h.querySelectorAll('link[rel="canonical" i]');if(cs.length>0){var href=cs[0].getAttribute('href');if(href){d.zcOrigCanonical=href;d.zcOrigCanonicalPath=pn;}for(var j=0;j<cs.length;j++)cs[j].remove();}d.zcQueryNoindexActive='1';}catch(e){}})()`;
