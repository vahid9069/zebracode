import { KitHomePageClient } from '@/components/home/KitHomePageClient';
import { getDictionary } from '@/i18n/getDictionary';
import { getLocalizedTools } from '@/lib/tools';

export default async function HomePage() {
  const dict = await getDictionary('fa');
  const tools = getLocalizedTools(dict);
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://kit.zebracode.ir').replace(/\/+$/, '');

  const homeSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://zebracode.ir/#organization',
        name: 'ZebraCode',
        alternateName: 'زبراکد',
        url: 'https://zebracode.ir/',
        logo: `${baseUrl}/logo-dark.png`,
        sameAs: [
          'https://zebracode.ir/',
          'https://kit.zebracode.ir/',
          'https://blog.zebracode.ir/',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        name: 'زبراکد کیت | ZebraCode Kit',
        url: `${baseUrl}/`,
        inLanguage: 'fa-IR',
        publisher: { '@id': 'https://zebracode.ir/#organization' },
        description: 'مجموعه ۵۱ ابزار آنلاین، رایگان و امن با پردازش ۱۰۰٪ در مرورگر و بدون ارسال فایل به سرور.',
      },
      {
        '@type': 'CollectionPage',
        '@id': `${baseUrl}/#collection`,
        name: 'جعبه ابزار آنلاین عمومی و محاسباتی زبراکد کیت',
        url: `${baseUrl}/`,
        isPartOf: { '@id': `${baseUrl}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: tools.length,
          itemListElement: tools.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.title,
            url: `${baseUrl}/${tool.slug}/`,
          })),
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }}
      />
      <KitHomePageClient locale="fa" dict={dict} />
    </>
  );
}
