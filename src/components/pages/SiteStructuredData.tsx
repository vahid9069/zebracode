import { getLocalizedUrl } from "@/lib/seo";
import { AllToolsList } from "@/lib/registry/tools";

type Props = {
  locale: 'fa' | 'en';
  path?: string;
  name?: string;
  description?: string;
};

export default function SiteStructuredData({ locale, path, name, description }: Props) {
  const rootUrl = getLocalizedUrl('/');
  const pageUrl = getLocalizedUrl(path || (locale === 'en' ? '/en' : '/'));
  const websiteUrl = getLocalizedUrl(locale === 'en' ? '/en' : '/');
  const isHome = !path || path === '/' || path === '/en';

  const tools = isHome ? Object.values(AllToolsList) : [];
  const prefix = locale === 'en' ? '/en' : '';

  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": `${rootUrl}#organization`,
      "name": "ZebraCode",
      "alternateName": "زبراکد",
      "url": rootUrl,
      "logo": `${rootUrl}logo-dark.png`,
      "description": locale === 'fa'
        ? "مجموعه رایگان ابزارهای آنلاین برنامه‌نویسی و توسعه‌دهندگان با پردازش ۱۰۰٪ محلی در مرورگر."
        : "Free browser-first developer tools for data conversion, formatting, and validation.",
      "sameAs": [
        "https://github.com/vahid9069/zebracode",
        "https://kit.zebracode.ir/",
        "https://blog.zebracode.ir/",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${websiteUrl}#website`,
      "url": websiteUrl,
      "name": "ZebraCode",
      "publisher": { "@id": `${rootUrl}#organization` },
      "inLanguage": locale === 'fa' ? 'fa-IR' : 'en',
    },
    {
      "@type": isHome ? "CollectionPage" : "WebPage",
      "@id": `${pageUrl}#webpage`,
      "url": pageUrl,
      ...(name ? { "name": name } : {}),
      ...(description ? { "description": description } : {}),
      "isPartOf": { "@id": `${websiteUrl}#website` },
      "inLanguage": locale === 'fa' ? 'fa-IR' : 'en',
      ...(isHome ? {
        "mainEntity": {
          "@type": "ItemList",
          "numberOfItems": tools.length,
          "itemListElement": tools.map((tool, index) => {
            const slug = tool.href.split('/').filter(Boolean).pop() || tool.type;
            return {
              "@type": "ListItem",
              "position": index + 1,
              "name": tool.title,
              "url": getLocalizedUrl(`${prefix}/${slug}`),
            };
          }),
        },
      } : {}),
    },
  ];

  const serialized = JSON.stringify({ "@context": "https://schema.org", "@graph": graph })
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return (
    <script
      id={`site-structured-data-${locale}`}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}
