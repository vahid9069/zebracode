import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as repository from '@/lib/repository';
import { getAllPosts, getCategories, getPostBySlug, getPostSummaries, getPostsByCategory, getRelatedPosts, htmlToBlocks } from '@/lib/repository';
import { filterPosts } from '@/lib/search';
import { absoluteUrl, authorPath, categoryPagePath, categoryPath, formatDate, getToolUrl, postPath, site } from '@/lib/site';
import { hasNoindexQueryParams, isInherentlyNoindexPath, syncQuerySeoTags } from '@/lib/seo';
import ArticleCatalog, { buildPaginationItems } from '@/components/ArticleCatalog';
import ArticleReader from '@/components/ArticleReader';
import CategoryPageView, { buildCategoryMetadata } from '@/components/CategoryPageView';
import { metadata as homeMetadata } from '@/app/page';
import ArticlePage, { generateMetadata, generateStaticParams } from '@/app/[slug]/page';
import AuthorPage, { generateMetadata as generateAuthorMetadata } from '@/app/author/[slug]/page';
import CategoryPage, { generateMetadata as generateCategoryMetadata, generateStaticParams as categoryParams } from '@/app/category/[...segments]/page';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

describe('static Persian blog content', () => {
    it('provides eight complete articles across six populated categories', async () => {
        const posts = await getAllPosts();
        const categories = await getCategories();
        expect(posts).toHaveLength(8);
        expect(categories).toHaveLength(6);
        expect(new Set(posts.map(post => post.slug)).size).toBe(posts.length);
        expect(posts.some(post => post.featured)).toBe(true);
        for (const category of categories) expect(posts.some(post => post.category === category.slug)).toBe(true);
        for (const post of posts) {
            expect(post.excerpt.length).toBeGreaterThan(50);
            expect(post.blocks.filter(block => block.type === 'heading').length).toBeGreaterThanOrEqual(3);
            expect(post.blocks.some(block => block.type === 'code')).toBe(true);
            expect(post.faq.length).toBeGreaterThanOrEqual(2);
            expect(post.tools).toHaveLength(2);
            expect(post.readingMinutes).toBeGreaterThan(0);
            expect(new Date(post.publishedAt).toISOString()).not.toBe('Invalid Date');
            const ids = post.blocks.filter(block => block.type === 'heading').map(block => block.id);
            expect(ids.every(id => /^[a-z][a-z0-9-]+$/.test(id))).toBe(true);
            expect(new Set(ids).size).toBe(ids.length);
        }
    });

    it('returns chronological data with lightweight summaries and safe copies', async () => {
        const posts = await getAllPosts();
        expect(posts.map(post => post.publishedAt)).toEqual(posts.map(post => post.publishedAt).sort().reverse());
        const summaries = await getPostSummaries();
        expect(summaries.every(post => !('blocks' in post) && !('tools' in post) && !('faq' in post))).toBe(true);
        const original = posts[0].title;
        posts[0].title = 'mutated'; posts[0].blocks.length = 0;
        expect((await getPostBySlug(posts[0].slug))?.title).toBe(original);
        expect((await getPostBySlug(posts[0].slug))?.blocks.length).toBeGreaterThan(0);
        expect(await getPostBySlug('not-an-article')).toBeUndefined();
    });

    it('filters categories and prioritizes related articles without self links', async () => {
        const post = (await getPostBySlug('json-to-typescript'))!;
        const related = await getRelatedPosts(post, 3);
        expect(related).toHaveLength(3);
        expect(related.every(item => item.slug !== post.slug)).toBe(true);
        expect(related[0].category).toBe(post.category);
        expect(await getRelatedPosts(post, 0)).toEqual([]);
        expect(await getRelatedPosts(post, -5)).toEqual([]);
        expect((await getPostsByCategory('security')).every(item => item.category === 'security')).toBe(true);
        expect(await getPostsByCategory('missing')).toEqual([]);
    });

    it('normalizes Persian/Arabic letters, half-spaces and diacritics in searches', async () => {
        const posts = await getPostSummaries();
        const sample = { ...posts[0], title: 'کار با نویسه‌های مخفی', excerpt: 'آموزش کاربردی کدنویسی', tags: ['JSON'] };
        expect(filterPosts([sample], 'كار')).toHaveLength(1);
        expect(filterPosts([sample], 'نُوِيسههاي')).toHaveLength(1);
        expect(filterPosts([sample], 'کار JSON')).toHaveLength(1);
        expect(filterPosts([sample], 'کار missing')).toHaveLength(0);
        expect(filterPosts(posts, '  ')).toHaveLength(8);
        expect(filterPosts(posts, '', 'security').every(post => post.category === 'security')).toBe(true);
        expect(filterPosts(posts, 'عبارت-ناموجود-برای-تست')).toEqual([]);
    });

    it('maps admin author to editorial branding and strips duplicate trailing FAQ', () => {
        const rawPost = {
            slug: 'test-admin-post',
            title: 'مقاله تستی',
            content: '<p>محتوای اصلی</p><h2>پرسش‌های متداول</h2><p>سوال ۱</p>',
            author: { name: 'admin' },
            faq: [{ question: 'سوال ۱', answer: 'پاسخ ۱' }],
        };
        const parsed = repository.toPost(rawPost);
        expect(parsed).toBeDefined();
        expect(parsed?.author.name).toBe('تحریریه زبراکد');
        expect(parsed?.author.role).toBe('تیم فنی و تولید محتوا');
        expect(parsed?.author.initials).toBe('ZC');
        expect(parsed?.blocks.some((b) => b.type === 'heading' && b.title.includes('متداول'))).toBe(false);
    });

    it('renders all published articles in the standard post grid without missing posts', async () => {
        const posts = (await getPostSummaries()).slice(0, 2);
        const categories = await getCategories();
        const html = renderToStaticMarkup(<ArticleCatalog initialPosts={posts} categories={categories} home featured={posts[0]} />);
        expect(html).toContain('zc-post-grid');
        expect(html).not.toContain('zc-post-grid-2');
        for (const post of posts) {
            expect(html).toContain(post.slug);
        }
    });
});

describe('blog routing and metadata', () => {
    it('generates every article/category with no API requests', async () => {
        expect(await generateStaticParams()).toHaveLength(8);
        expect(await categoryParams()).toHaveLength(6);
        const sitemapEntries = await sitemap();
        expect(sitemapEntries).toHaveLength(15);
        expect(sitemapEntries.map((entry) => entry.url)).toEqual(
            expect.arrayContaining([
                absoluteUrl('/'),
                absoluteUrl(categoryPath('data')),
                absoluteUrl(postPath('json-debugging')),
            ])
        );
        expect(sitemapEntries.some((entry) => entry.url.includes('/author/'))).toBe(false);
        expect(sitemapEntries.some((entry) => entry.url.includes('/page/'))).toBe(false);
        expect(sitemapEntries.every((entry) => entry.url.endsWith('/'))).toBe(true);
        expect(homeMetadata.robots).toEqual({ index: site.indexable, follow: true });
        const categoryMeta = await generateCategoryMetadata({ params: Promise.resolve({ segments: ['security'] }) });
        expect(categoryMeta.robots).toEqual({ index: site.indexable, follow: true });
        const authorMeta = await generateAuthorMetadata({ params: Promise.resolve({ slug: 'zebracode-editorial' }) });
        expect(authorMeta.robots).toEqual({ index: false, follow: true });
        expect(authorMeta.alternates?.canonical).toBe(absoluteUrl(authorPath('zebracode-editorial')));
        expect(postPath('json-debugging')).toBe('/json-debugging/');
        expect(categoryPath('data')).toBe('/category/data/');
        expect(categoryPagePath('data', 1)).toBe('/category/data/');
        expect(categoryPagePath('data', 2)).toBe('/category/data/page/2/');
        expect(new URL(absoluteUrl(postPath('json-debugging'))).pathname).toBe('/blog/json-debugging/');
        expect(new URL(getToolUrl('json-format')).pathname).toBe('/json-format/');
        expect(formatDate('2026-10-17')).not.toContain('Invalid');
    });

    it('sets specific article canonical/social metadata and rejects unknown articles', async () => {
        const post = (await getPostBySlug('json-debugging'))!;
        const metadata = await generateMetadata({ params: Promise.resolve({ slug: post.slug }) });
        expect(metadata.title).toBe(post.title);
        expect(metadata.description).toBe(post.excerpt);
        expect(metadata.alternates?.canonical).toBe(absoluteUrl(postPath(post.slug)));
        expect(metadata.openGraph).toMatchObject({ type: 'article', locale: 'fa_IR' });
        await expect(ArticlePage({ params: Promise.resolve({ slug: 'missing' }) })).rejects.toThrow();
    });

    it('prioritizes Rank Math SEO metadata and directives when present', async () => {
        const post = (await getPostBySlug('json-debugging'))!;
        const customPost = {
            ...post,
            seo: {
                title: 'عنوان اختصاصی رنک مث',
                description: 'توضیحات اختصاصی سئو رنک مث',
                focusKeyword: 'دیباگ جیسون',
                canonicalUrl: 'https://zebracode.ir/custom-canonical/',
                isNoindex: true,
                isNofollow: true,
                ogImage: 'https://zebracode.ir/og-image.webp',
            },
        };
        const spy = vi.spyOn(repository, 'getPostBySlug').mockResolvedValueOnce(customPost);
        const metadata = await generateMetadata({ params: Promise.resolve({ slug: post.slug }) });
        spy.mockRestore();

        expect(metadata.title).toBe('عنوان اختصاصی رنک مث');
        expect(metadata.description).toBe('توضیحات اختصاصی سئو رنک مث');
        expect(metadata.alternates?.canonical).toBe('https://zebracode.ir/custom-canonical/');
        expect(metadata.keywords).toContain('دیباگ جیسون');
        expect(metadata.robots).toEqual({ index: false, follow: false });
        expect(metadata.openGraph?.images).toEqual([
            expect.objectContaining({ url: 'https://zebracode.ir/og-image.webp' }),
        ]);
    });
});

describe('server-rendered Persian reading experience', () => {
    it('includes home search, categories and every actual article', async () => {
        const posts = await getPostSummaries(); const categories = await getCategories();
        const html = renderToStaticMarkup(<ArticleCatalog initialPosts={posts} categories={categories} home featured={posts[0]} />);
        expect(html).toContain('role="search"');
        expect(html).toContain('aria-live="polite"');
        expect(html).toContain('aria-pressed="true"');
        expect(html).toContain('آخرین مقالات');
        for (const post of posts) expect(html).toContain(post.slug);
    });

    it('renders readable code, TOC, FAQ and tools for every article with matching JSON-LD', async () => {
        for (const post of await getAllPosts()) {
            const html = renderToStaticMarkup(await ArticlePage({ params: Promise.resolve({ slug: post.slug }) }));
            expect(html.match(/<h1[ >]/g)).toHaveLength(1);
            expect(html).toContain('dir="rtl"');
            expect(html).toContain('dir="ltr"');
            expect(html).toContain('کپی کد');
            expect(html).toContain('id="reading-faq"');
            for (const heading of post.blocks.filter(block => block.type === 'heading')) {
                expect(html).toContain(`id="${heading.id}"`);
                expect(html).toContain(`href="#${heading.id}"`);
            }
            const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
            const article = data['@graph'].find((node: { '@type': string }) => node['@type'] === 'BlogPosting');
            const faq = data['@graph'].find((node: { '@type': string }) => node['@type'] === 'FAQPage');
            expect(article.headline).toBe(post.title);
            expect(article.author.name).toBe(post.author.name);
            expect(faq.mainEntity.map((item: { name: string }) => item.name)).toEqual(post.faq.map(item => item.question));
        }
    });

    it('treats code and body strings as text, never executable markup', async () => {
        const post = (await getPostBySlug('json-debugging'))!;
        post.blocks = [{ type: 'paragraph', text: '<img src=x onerror=alert(1)>' }, { type: 'code', language: 'html', code: '<script>alert(1)</script>' }];
        const html = renderToStaticMarkup(<ArticleReader post={post} categories={await getCategories()} related={[]} />);
        expect(html).toContain('&lt;script&gt;');
        expect(html).toContain('&lt;img');
        expect(html).not.toContain('<img src=x');
        expect(html).not.toContain('<script>alert');
    });

    it('preserves boundary whitespace around inline strong and code tokens', async () => {
        const post = (await getPostBySlug('json-debugging'))!;
        post.blocks = htmlToBlocks('<p>پیاده‌سازی اصولی <strong>امنیت کاربردی وب</strong> نیازمند <code>Report-Only</code> است.</p>');
        const html = renderToStaticMarkup(<ArticleReader post={post} categories={await getCategories()} related={[]} />);
        expect(html).toContain('<span>پیاده‌سازی اصولی </span><strong>امنیت کاربردی وب</strong><span> نیازمند </span><code>Report-Only</code><span> است.</span>');
    });

    it('recovers fenced, stray-backtick, and collapsed Nginx/config code blocks trapped inside paragraphs', () => {
        const blocks = htmlToBlocks(
            '<p>```php<br />$user = ‘admin’;<br />echo “ok”;<br />```</p>' +
            '<p>`sql SELECT * FROM users WHERE id = 1;`</p>' +
            '<p>`nginx add_header X-Frame-Options “SAMEORIGIN” always; add_header X-Content-Type-Options “nosniff” always;</p>' +
            '<p>add_header Referrer-Policy “strict-origin-when-cross-origin”; proxy_pass http://127.0.0.1:3000;</p>' +
            '<p><code>const x = 1;\nconst y = 2;</code></p>' +
            '<p>یک پاراگراف عادی با <code>SameSite</code> در متن.</p>'
        );
        expect(blocks).toEqual([
            { type: 'code', language: 'php', code: "$user = 'admin';\necho \"ok\";" },
            { type: 'code', language: 'sql', code: 'SELECT * FROM users WHERE id = 1;' },
            {
                type: 'code',
                language: 'nginx',
                code: 'add_header X-Frame-Options "SAMEORIGIN" always;\nadd_header X-Content-Type-Options "nosniff" always;',
            },
            {
                type: 'code',
                language: 'nginx',
                code: 'add_header Referrer-Policy "strict-origin-when-cross-origin";\nproxy_pass http://127.0.0.1:3000;',
            },
            { type: 'code', language: 'text', code: 'const x = 1;\nconst y = 2;' },
            {
                type: 'paragraph',
                text: 'یک پاراگراف عادی با SameSite در متن.',
                tokens: [
                    { type: 'text', text: 'یک پاراگراف عادی با ' },
                    { type: 'code', text: 'SameSite' },
                    { type: 'text', text: ' در متن.' },
                ],
            },
        ]);
    });

    it('renders the Google preferred source badge in article headers', async () => {
        const post = (await getPostBySlug('json-debugging'))!;
        const html = renderToStaticMarkup(<ArticleReader post={post} categories={await getCategories()} related={[]} />);
        expect(html).toContain('google-follow-badge');
        expect(html).toContain('ما رو در گوگل ببین');
        expect(html).toContain('https://www.google.com/preferences/source?q=blog.zebracode.ir');
    });

    it('recovers and merges TypeScript code blocks split across paragraphs by WordPress wpautop', () => {
        const brokenHtml =
            '<pre class="wp-block-code"><code class="language-typescript">import { create } from &#8216;zustand&#8217;;</code></pre>' +
            '<p>interface FilterState { query: string; selectedIds: string[]; reset: () => void; }</p>' +
            '<pre class="wp-block-code"><code>export const useFilterStore = create((set) => ({ query: “”, items: […prev] }));</code></pre>' +
            '<p>توضیح فارسی درباره مدیریت استیت با <code>useFilterStore</code> در پروژه.</p>' +
            '<pre class="wp-block-code"><code class="language-typescript">import { createSlice, PayloadAction } from &#8216;@reduxjs/toolkit&#8217;;</code></pre>' +
            '<p>interface FilterSliceState { query: string; selectedIds: string[]; }</p>' +
            '<p>const initialState: FilterSliceState = { query: ””, selectedIds: [], };</p>' +
            '<p>export const filterSlice = createSlice({ name: ‘filters’, initialState, reducers: {} });</p>' +
            '<pre class="wp-block-code"><code>export default filterSlice.reducer;</code></pre>';

        const blocks = htmlToBlocks(brokenHtml);
        expect(blocks).toHaveLength(3);
        expect(blocks[0]).toMatchObject({ type: 'code', language: 'typescript' });
        if (blocks[0].type === 'code') {
            expect(blocks[0].code).toContain("import { create } from 'zustand';");
            expect(blocks[0].code).toContain('interface FilterState');
            expect(blocks[0].code).toContain('export const useFilterStore');
            expect(blocks[0].code).toContain('[...prev]');
            expect(blocks[0].code).toContain('query: ""');
        }
        expect(blocks[1]).toMatchObject({ type: 'paragraph' });
        expect(blocks[2]).toMatchObject({ type: 'code', language: 'typescript' });
        if (blocks[2].type === 'code') {
            expect(blocks[2].code).toContain("import { createSlice, PayloadAction } from '@reduxjs/toolkit';");
            expect(blocks[2].code).toContain('interface FilterSliceState');
            expect(blocks[2].code).toContain('const initialState: FilterSliceState');
            expect(blocks[2].code).toContain("name: 'filters'");
            expect(blocks[2].code).toContain('export default filterSlice.reducer;');
        }
    });

    it('renders clickable category links on cards and paginates large article lists', async () => {
        const posts = await getPostSummaries();
        const categories = await getCategories();
        const html = renderToStaticMarkup(
            <ArticleCatalog initialPosts={posts} categories={categories} home featured={posts[0]} pageSize={3} />
        );

        expect(html).toContain('aria-label="صفحه‌بندی مقالات"');
        expect(html).toContain('صفحه ۱ از ۳');
        expect(html).toContain('href="/category/data"');
        expect(html).toContain(posts[0].slug);
        expect(html).toContain(posts[1].slug);
        expect(html).toContain(posts[2].slug);
        expect(html).not.toContain(posts[3].slug);

        expect(buildPaginationItems(1, 3)).toEqual([1, 2, 3]);
        expect(buildPaginationItems(5, 10)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
        expect(buildPaginationItems(1, 10)).toEqual([1, 2, 'ellipsis', 10]);
    });

    it('preserves angle-bracket syntax, fixes wptexturize code artifacts, merges unclosed-brace splits, and sanitizes generated hero alt', () => {
        const html =
            '<pre class="wp-block-code"><code class="language-sql">— مثال کوئری ترکیبی\nSELECT id FROM document_chunks ORDER BY embedding <=> \'[0.01]\'::vector;</code></pre>' +
            '<pre class="wp-block-code"><code class="language-typescript">const state = { query: ”, action: (a: PayloadAction<string>) => a };</code></pre>' +
            '<pre class="wp-block-code"><code class="language-javascript">async function startPasskeyLogin() {\n  const ok = await fetch(\'/api\');</code></pre>' +
            '<pre class="wp-block-code"><code>  return ok;\n}</code></pre>';

        const blocks = htmlToBlocks(html);
        expect(blocks).toHaveLength(3);
        expect(blocks[0]).toMatchObject({ type: 'code', language: 'sql' });
        if (blocks[0].type === 'code') {
            expect(blocks[0].code).toContain('-- مثال کوئری ترکیبی');
            expect(blocks[0].code).toContain('<=>');
        }
        expect(blocks[1]).toMatchObject({ type: 'code', language: 'typescript' });
        if (blocks[1].type === 'code') {
            expect(blocks[1].code).toContain("query: ''");
            expect(blocks[1].code).toContain('PayloadAction<string>');
        }
        expect(blocks[2]).toMatchObject({ type: 'code', language: 'javascript' });
        if (blocks[2].type === 'code') {
            expect(blocks[2].code).toContain('startPasskeyLogin');
            expect(blocks[2].code).toContain('return ok;\n}');
        }

        const parsed = repository.toPost({
            slug: 'alt-check',
            title: 'معماری دیتابیس برداری',
            content: '<p>متن تست</p>',
            featured_image: {
                url: 'https://example.com/hero.webp',
                alt: 'Gemini Generated Image v83e89v83e89v83e compressed',
            },
        });
        expect(parsed?.featuredImage?.alt).toBe('معماری دیتابیس برداری');
    });

    it('renders category page with navigable category links and accurate counts', async () => {
        const html = renderToStaticMarkup(await CategoryPage({ params: Promise.resolve({ segments: ['security'] }) }));
        expect(html).toContain('aria-current="page"');
        expect(html).toContain('href="/category/data"');
        expect(html).toContain('توسعه و برنامه‌نویسی</span><span class="zc-filter-count">۳</span>');
        expect(html).toContain('href="/"');
        expect(html).toContain('مقالات این موضوع');
    });

    it('enforces SEO rules for category pagination, query params, authors, and robots.txt', async () => {
        const categories = await getCategories();
        const securityCat = categories.find((c) => c.slug === 'security')!;
        const allPosts = await getPostSummaries();

        // Page 1 metadata & description
        const metaPage1 = buildCategoryMetadata(securityCat, 1);
        expect(metaPage1.title).toBe(securityCat.name);
        expect(metaPage1.alternates?.canonical).toBe(absoluteUrl(categoryPath('security')));
        expect(metaPage1.robots).toEqual({ index: site.indexable, follow: true });

        const htmlPage1 = renderToStaticMarkup(
            <CategoryPageView category={securityCat} categories={categories} allPosts={allPosts} page={1} />
        );
        expect(htmlPage1).toContain(securityCat.description);

        // Page 2 metadata & hidden intro description
        const metaPage2 = buildCategoryMetadata(securityCat, 2);
        expect(metaPage2.title).toBe(`${securityCat.name} — صفحه ۲`);
        expect(metaPage2.alternates?.canonical).toBe(absoluteUrl(categoryPagePath('security', 2)));
        expect(metaPage2.robots).toEqual({ index: site.indexable, follow: true });

        const htmlPage2 = renderToStaticMarkup(
            <CategoryPageView category={securityCat} categories={categories} allPosts={allPosts} page={2} />
        );
        expect(htmlPage2).not.toContain(securityCat.description);
        expect(htmlPage2).toContain(`${securityCat.name} — صفحه ۲`);

        // Query param noindex detection
        expect(hasNoindexQueryParams('?q=json')).toBe(true);
        expect(hasNoindexQueryParams('?q=')).toBe(true);
        expect(hasNoindexQueryParams('?s=jwt')).toBe(true);
        expect(hasNoindexQueryParams('?sort=newest')).toBe(true);
        expect(hasNoindexQueryParams('?filter=saved')).toBe(true);
        expect(hasNoindexQueryParams('?page=2&SORT=asc')).toBe(true);
        expect(hasNoindexQueryParams('?page=2')).toBe(false);
        expect(hasNoindexQueryParams('')).toBe(false);

        // Author page still renders cleanly while marked noindex, follow
        const authorHtml = renderToStaticMarkup(await AuthorPage({ params: Promise.resolve({ slug: 'zebracode-editorial' }) }));
        expect(authorHtml).toContain('تحریریه زبراکد');

        // /category/[slug]/page/1/ must never be generated or accepted, and page 1 links point to /category/[slug]/
        const generatedCategoryParams = await categoryParams();
        expect(generatedCategoryParams.some((p) => p.segments[1] === 'page' && p.segments[2] === '1')).toBe(false);
        await expect(CategoryPage({ params: Promise.resolve({ segments: ['security', 'page', '1'] }) })).rejects.toThrow();

        const paginatedCatalogHtml = renderToStaticMarkup(
            <ArticleCatalog
                initialPosts={allPosts}
                categories={categories}
                initialCategory="development"
                categoryPaginationSlug="development"
                initialPage={2}
                pageSize={1}
            />
        );
        expect(paginatedCatalogHtml).toContain('href="/category/development"');
        expect(paginatedCatalogHtml).not.toContain('/page/1');

        // syncQuerySeoTags: single robots tag, temporary canonical removal, and safe SPA restoration
        const createMockDocument = (initialRobots: string, initialCanonical: string) => {
            type MockEl = {
                tag: string;
                attrs: Record<string, string>;
                getAttribute: (name: string) => string | null;
                setAttribute: (name: string, value: string) => void;
                removeAttribute: (name: string) => void;
                remove: () => void;
            };
            const headNodes: MockEl[] = [];
            const makeEl = (tag: string, attrs: Record<string, string> = {}): MockEl => {
                const el: MockEl = {
                    tag: tag.toLowerCase(),
                    attrs: { ...attrs },
                    getAttribute(name: string) {
                        return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
                    },
                    setAttribute(name: string, value: string) {
                        this.attrs[name] = value;
                    },
                    removeAttribute(name: string) {
                        delete this.attrs[name];
                    },
                    remove() {
                        const idx = headNodes.indexOf(el);
                        if (idx >= 0) headNodes.splice(idx, 1);
                    },
                };
                return el;
            };
            headNodes.push(makeEl('meta', { name: 'robots', content: initialRobots }));
            headNodes.push(makeEl('link', { rel: 'canonical', href: initialCanonical }));

            const matchSelector = (selector: string) => {
                if (selector.startsWith('meta[name="robots"')) {
                    return headNodes.filter((el) => el.tag === 'meta' && el.attrs.name?.toLowerCase() === 'robots');
                }
                if (selector.startsWith('link[rel="canonical"')) {
                    return headNodes.filter((el) => el.tag === 'link' && el.attrs.rel?.toLowerCase() === 'canonical');
                }
                return [];
            };

            const dataset: Record<string, string> = {};
            const doc = {
                documentElement: { dataset },
                head: {
                    querySelector: (selector: string) => matchSelector(selector)[0] ?? null,
                    querySelectorAll: (selector: string) => matchSelector(selector),
                    appendChild: (el: MockEl) => {
                        headNodes.push(el);
                        return el;
                    },
                },
                createElement: (tag: string) => makeEl(tag),
            } as unknown as Document;

            return { doc, headNodes };
        };

        // 1) Parameterized URL updates existing robots (no duplicate) and removes canonical
        const mock1 = createMockDocument('index, follow', 'https://blog.zebracode.ir/');
        syncQuerySeoTags(mock1.doc, '/', '?q=json');
        expect(mock1.headNodes.filter((n) => n.tag === 'meta' && n.attrs.name === 'robots')).toHaveLength(1);
        expect(mock1.headNodes.find((n) => n.tag === 'meta')?.attrs.content).toBe('noindex, follow');
        expect(mock1.headNodes.filter((n) => n.tag === 'link' && n.attrs.rel === 'canonical')).toHaveLength(0);

        // 2) Returning to clean same pathname restores both robots and canonical
        syncQuerySeoTags(mock1.doc, '/', '');
        expect(mock1.headNodes.find((n) => n.tag === 'meta')?.attrs.content).toBe('index, follow');
        expect(mock1.headNodes.find((n) => n.tag === 'link')?.attrs.href).toBe('https://blog.zebracode.ir/');

        // 3) Navigating from parameterized URL to inherently noindex /author/* preserves noindex
        const mock2 = createMockDocument('index, follow', 'https://blog.zebracode.ir/');
        syncQuerySeoTags(mock2.doc, '/', '?sort=newest');
        expect(isInherentlyNoindexPath('/author/zebracode-editorial/')).toBe(true);
        expect(isInherentlyNoindexPath('/blog/author/zebracode-editorial/')).toBe(true);
        syncQuerySeoTags(mock2.doc, '/author/zebracode-editorial/', '');
        expect(mock2.headNodes.find((n) => n.tag === 'meta')?.attrs.content).toBe('noindex, follow');

        // 4) Navigating from parameterized URL to normal article restores index, follow
        const mock3 = createMockDocument('index, follow', 'https://blog.zebracode.ir/');
        syncQuerySeoTags(mock3.doc, '/', '?filter=saved');
        syncQuerySeoTags(mock3.doc, '/json-debugging/', '');
        expect(mock3.headNodes.find((n) => n.tag === 'meta')?.attrs.content).toBe('index, follow');

        // robots.txt never disallows noindex routes when indexable
        const prevIndexable = site.indexable;
        site.indexable = true;
        try {
            const robotsConfig = robots();
            const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules : [robotsConfig.rules];
            expect(rules.every((rule) => !rule.disallow)).toBe(true);
            expect(robotsConfig.sitemap).toBe(absoluteUrl('/sitemap.xml'));
        } finally {
            site.indexable = prevIndexable;
        }
    });
});
