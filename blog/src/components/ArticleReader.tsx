import Link from 'next/link';
import CodeBlock from '@/components/CodeBlock';
import PostArtwork from '@/components/PostArtwork';
import ArticleReadingBar from '@/components/ArticleReadingBar';
import TableOfContents from '@/components/TableOfContents';
import BackToTop from '@/components/BackToTop';
import ImageLightbox from '@/components/ImageLightbox';
import CommentsSection from '@/components/CommentsSection';
import ArticleAudioPlayer from '@/components/ArticleAudioPlayer';
import ArticleEngagementBar from '@/components/ArticleEngagementBar';
import { AdBanner } from '@/components/AdBanner';
import { absoluteUrl, categoryPath, formatDate, formatNumber, getToolUrl, postPath } from '@/lib/site';
import type { ArticleBlock, Category, InlineToken, Post, PostSummary } from '@/lib/types';

interface ArticleReaderProps {
    post: Post;
    categories: Category[];
    related: PostSummary[];
    commentsApiBase?: string;
    prevPost?: PostSummary;
    nextPost?: PostSummary;
}

function renderInlineTokens(tokens?: InlineToken[], fallbackText?: string) {
    if (!tokens || tokens.length === 0) {
        return fallbackText ?? null;
    }
    return tokens.map((token, idx) => {
        switch (token.type) {
            case 'bold':
                return <strong key={idx}>{token.text}</strong>;
            case 'code':
                return <code key={idx}>{token.text}</code>;
            case 'link':
                return (
                    <a
                        key={idx}
                        href={token.href}
                        target={token.isExternal ? '_blank' : undefined}
                        rel={token.isExternal ? 'noopener noreferrer' : undefined}
                    >
                        {token.text}
                    </a>
                );
            default:
                return <span key={idx}>{token.text}</span>;
        }
    });
}

function ArticleContentBlock({ block }: { block: ArticleBlock }) {
    switch (block.type) {
        case 'paragraph':
            return <p>{renderInlineTokens(block.tokens, block.text)}</p>;
        case 'heading':
            return block.level === 3 ? (
                <h3 id={block.id}>{block.title}</h3>
            ) : (
                <h2 id={block.id}>{block.title}</h2>
            );
        case 'image':
            return <ImageLightbox src={block.url} alt={block.alt || ''} caption={block.caption} />;
        case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
                <ListTag>
                    {block.items.map((item, index) => (
                        <li key={index}>{renderInlineTokens(block.itemTokens?.[index], item)}</li>
                    ))}
                </ListTag>
            );
        }
        case 'code':
            return <CodeBlock language={block.language} code={block.code} caption={block.caption} />;
        case 'callout':
            return (
                <aside className={`article-callout article-callout-${block.tone ?? 'note'}`}>
                    <strong>{block.title}</strong>
                    <p>{block.text}</p>
                </aside>
            );
        case 'table':
            return (
                <div className="article-table-scroll" role="region" aria-label={`جدول مقایسه: ${block.headers.join('، ')}`} tabIndex={0}>
                    <table>
                        <thead><tr>{block.headers.map((header, index) => <th key={index} scope="col">{header}</th>)}</tr></thead>
                        <tbody>{block.rows.map((row, index) => (
                            <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
                        ))}</tbody>
                    </table>
                </div>
            );
    }
}

export default function ArticleReader({ post, categories, related, commentsApiBase, prevPost, nextPost }: ArticleReaderProps) {
    const category = categories.find((item) => item.slug === post.category);
    const hasContents = post.blocks.some((block) => block.type === 'heading') || post.faq.length > 0 || post.references.length > 0;

    return (
        <div className="article-page" dir="rtl">
            <nav className="article-breadcrumb" aria-label="مسیر صفحه">
                <ol>
                    <li><Link href="/">وبلاگ</Link></li>
                    {category && <li><Link href={categoryPath(category.slug)}>{category.name}</Link></li>}
                    <li aria-current="page">{post.title}</li>
                </ol>
            </nav>

            <article aria-labelledby="article-title">
                <header className="article-header">
                    <div className="article-heading-copy">
                        {category && <Link className="article-category" href={categoryPath(category.slug)}>{category.name}</Link>}
                        <h1 id="article-title">{post.title}</h1>
                        <p className="article-deck">{post.excerpt}</p>
                        <div className="article-meta">
                            <div className="article-byline">
                                <span className="article-avatar" aria-hidden="true">
                                    {post.author.avatarUrl ? <img src={post.author.avatarUrl} alt={post.author.name} loading="lazy" /> : post.author.initials}
                                </span>
                                <div><strong>{post.author.name}</strong><span>{post.author.role}</span></div>
                            </div>
                            <div className="article-dates">
                                <span>انتشار: <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time></span>
                                {post.updatedAt && post.updatedAt !== post.publishedAt && <span>به‌روزرسانی: <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time></span>}
                                <span>{formatNumber(post.readingMinutes)} دقیقه مطالعه</span>
                            </div>
                        </div>
                        <ArticleEngagementBar
                            slug={post.slug}
                            title={post.title}
                            url={absoluteUrl(postPath(post.slug))}
                            initialViews={post.views ?? 0}
                            initialLikes={post.likes ?? 0}
                            commentCount={post.comments?.length ?? 0}
                            apiBaseUrl={commentsApiBase}
                        />
                        <ArticleAudioPlayer
                            audioUrl={post.audioUrl}
                            audioDuration={post.audioDuration}
                            title={post.title}
                        />
                    </div>
                    <div className="article-hero-art">
                        {post.featuredImage?.url ? (
                            <img
                                src={post.featuredImage.url}
                                alt={post.featuredImage.alt || post.title}
                                className="article-hero-img"
                                loading="eager"
                            />
                        ) : (
                            <PostArtwork variant={post.cover} />
                        )}
                    </div>
                </header>
                <ArticleReadingBar title={post.title} />

                <div className="reading-shell">
                    <div className="article-main-content">
                        {hasContents && (
                            <details className="reading-toc reading-toc-mobile">
                                <summary>در این مقاله می‌خوانید</summary>
                                <nav aria-label="فهرست مقاله"><TableOfContents post={post} /></nav>
                            </details>
                        )}
                        <div className="article-prose">
                            <AdBanner placement="before_content" post={post} categorySlug={post.category} />

                            {post.blocks.map((block, index) => {
                                const isMiddle = index === Math.floor(post.blocks.length / 2) && post.blocks.length > 3;
                                const isAfterParagraph2 = index === 2;
                                return (
                                    <div key={block.type === 'heading' ? block.id : index}>
                                        <ArticleContentBlock block={block} />
                                        {isAfterParagraph2 && (
                                            <AdBanner placement="after_paragraph" paragraphIndex={2} post={post} categorySlug={post.category} />
                                        )}
                                        {isMiddle && (
                                            <AdBanner placement="middle_content" post={post} categorySlug={post.category} />
                                        )}
                                    </div>
                                );
                            })}

                            <AdBanner placement="after_content" post={post} categorySlug={post.category} />

                            {post.faq.length > 0 && (
                                <section className="article-faq" aria-labelledby="reading-faq">
                                    <h2 id="reading-faq">پرسش‌های متداول</h2>
                                    {post.faq.map((item, index) => (
                                        <details key={index}>
                                            <summary>{item.question}</summary>
                                            <p>{item.answer}</p>
                                        </details>
                                    ))}
                                </section>
                            )}

                            {post.references.length > 0 && (
                                <section className="article-references" aria-labelledby="reading-references">
                                    <h2 id="reading-references">منابع و مطالعه بیشتر</h2>
                                    <ul>{post.references.map((reference, index) => (
                                        <li key={index}><a href={reference.url} rel="noreferrer">{reference.label}<span aria-hidden="true"> ↗</span></a></li>
                                    ))}</ul>
                                </section>
                            )}
                        </div>

                        {post.tags.length > 0 && <div className="article-tags" aria-label="موضوع‌های مقاله">{post.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}

                        <section className="article-author" aria-label="درباره نویسنده">
                            <span className="article-avatar" aria-hidden="true">
                                {post.author.avatarUrl ? <img src={post.author.avatarUrl} alt={post.author.name} loading="lazy" /> : post.author.initials}
                            </span>
                            <div><span className="article-eyebrow">درباره نویسنده</span><h2>{post.author.name}</h2><p className="article-author-role">{post.author.role}</p><p>{post.author.bio}</p></div>
                        </section>
                    </div>

                    {(hasContents || related.length > 0) && (
                        <aside className="article-toc-sidebar" aria-label="فهرست مطالب و پیشنهادها">
                            {hasContents && (
                                <div className="article-toc-sticky-box reading-toc">
                                    <span className="toc-sidebar-heading">فهرست محتوا</span>
                                    <nav aria-label="فهرست مطالب"><TableOfContents post={post} /></nav>
                                </div>
                            )}
                            {(prevPost || nextPost) && (
                <nav className="mt-10 grid gap-4 sm:grid-cols-2" aria-label="ناوبری مقاله‌ها">
                    {prevPost ? (
                        <Link
                            href={postPath(prevPost.slug)}
                            className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand)]"
                        >
                            <span className="block text-[11px] font-semibold text-[var(--muted)]">← مقاله قبلی</span>
                            <strong className="mt-1 block text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)]">
                                {prevPost.title}
                            </strong>
                        </Link>
                    ) : <div />}
                    {nextPost && (
                        <Link
                            href={postPath(nextPost.slug)}
                            className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--brand)]"
                        >
                            <span className="block text-[11px] font-semibold text-[var(--muted)]">مقاله بعدی →</span>
                            <strong className="mt-1 block text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)]">
                                {nextPost.title}
                            </strong>
                        </Link>
                    )}
                </nav>
            )}

            {related.length > 0 && (
                                <div className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
                                    <span className="mb-3 block text-xs font-bold text-[var(--ink)]">مطالب پیشنهادی</span>
                                    <ul className="space-y-3">
                                        {related.slice(0, 3).map((item) => (
                                            <li key={item.slug} className="border-b border-[var(--line-subtle)] pb-2.5 last:border-b-0 last:pb-0">
                                                <Link href={postPath(item.slug)} className="block text-xs font-semibold leading-5 text-[var(--ink)] transition hover:text-[var(--brand)]">
                                                    {item.title}
                                                </Link>
                                                <span className="mt-1 block text-[11px] text-[var(--muted)]">
                                                    {formatNumber(item.readingMinutes)} دقیقه مطالعه
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </aside>
                    )}
                </div>
            </article>

            {/* Author Bio Box */}
            <aside className="mt-8 flex items-start gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5" aria-label="درباره نویسنده">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--brand)] text-sm font-bold text-white" aria-hidden="true">
                    {post.author.avatarUrl ? <img src={post.author.avatarUrl} alt={post.author.name} className="h-full w-full object-cover" loading="lazy" /> : post.author.initials}
                </span>
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-bold text-[var(--ink)]">{post.author.name}</strong>
                        <span className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand)]">
                            {post.author.role}
                        </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-6 text-[var(--muted)] sm:text-sm">{post.author.bio}</p>
                </div>
            </aside>

            {post.tools.length > 0 && (
                <section className="article-tools" aria-labelledby="reading-tools-title">
                    <div className="article-section-heading">
                        <h2 id="reading-tools-title">ابزارهای مرتبط</h2>
                        <p>مثال‌ها و ایده‌های این مقاله را با ابزارهای زبراکد امتحان کنید.</p>
                    </div>
                    <ul>
                        {post.tools.map((tool) => {
                            const targetHref = tool.url || getToolUrl(tool.slug);
                            const isExternal = Boolean(tool.url);
                            return (
                                <li key={tool.slug}>
                                    <a
                                        href={targetHref}
                                        target={isExternal ? '_blank' : undefined}
                                        rel={isExternal ? 'noopener noreferrer' : undefined}
                                    >
                                        <strong>{tool.title}<span aria-hidden="true"> ↗</span></strong>
                                        <span>{tool.description}</span>
                                    </a>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            {commentsApiBase && (
                <CommentsSection
                    slug={post.slug}
                    initialComments={post.comments ?? []}
                    apiBaseUrl={commentsApiBase}
                />
            )}

            {(prevPost || nextPost) && (
                <nav className="mt-10 grid gap-4 sm:grid-cols-2" aria-label="ناوبری مقاله‌ها">
                    {prevPost ? (
                        <Link
                            href={postPath(prevPost.slug)}
                            className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand)]"
                        >
                            <span className="block text-[11px] font-semibold text-[var(--muted)]">← مقاله قبلی</span>
                            <strong className="mt-1 block text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)]">
                                {prevPost.title}
                            </strong>
                        </Link>
                    ) : <div />}
                    {nextPost && (
                        <Link
                            href={postPath(nextPost.slug)}
                            className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-left transition hover:border-[var(--brand)]"
                        >
                            <span className="block text-[11px] font-semibold text-[var(--muted)]">مقاله بعدی →</span>
                            <strong className="mt-1 block text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)]">
                                {nextPost.title}
                            </strong>
                        </Link>
                    )}
                </nav>
            )}

            {related.length > 0 && (
                <section className="article-related" aria-labelledby="article-related-title">
                    <div className="article-related-heading">
                        <div>
                            <h2 id="article-related-title">مطالب مرتبط</h2>
                        </div>
                        <Link href="/">همه مقاله‌ها <span aria-hidden="true">←</span></Link>
                    </div>
                    <div className="article-related-grid">{related.map((item) => (
                        <article key={item.slug} className="article-related-card">
                            <div className="article-related-meta"><span>{categories.find((entry) => entry.slug === item.category)?.name ?? 'مقاله'}</span><span>{formatNumber(item.readingMinutes)} دقیقه</span></div>
                            <h3><Link href={postPath(item.slug)}>{item.title}</Link></h3><p>{item.excerpt}</p>
                            <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time>
                        </article>
                    ))}</div>
                </section>
            )}
            <BackToTop />
        </div>
    );
}
