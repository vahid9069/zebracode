import { KitHomePageClient } from '@/components/home/KitHomePageClient';
import { getDictionary } from '@/i18n/getDictionary';
import { getLocalizedTools } from '@/lib/tools';

export default async function EnHomePage() {
  const dict = await getDictionary('en');
  const tools = getLocalizedTools(dict);
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://kit.zebracode.ir').replace(/\/+$/, '');

  const homeSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://zebracode.ir/#organization',
        name: 'ZebraCode',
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
        '@id': `${baseUrl}/en/#website`,
        name: 'ZebraCode Kit',
        url: `${baseUrl}/en/`,
        inLanguage: 'en',
        publisher: { '@id': 'https://zebracode.ir/#organization' },
        description: '51 fast, client-side, privacy-focused online daily & utility tools with zero server uploads.',
      },
      {
        '@type': 'CollectionPage',
        '@id': `${baseUrl}/en/#collection`,
        name: 'ZebraCode Kit — Free Online Daily & Utility Tools',
        url: `${baseUrl}/en/`,
        isPartOf: { '@id': `${baseUrl}/en/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: tools.length,
          itemListElement: tools.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.title,
            url: `${baseUrl}/en/${tool.slug}/`,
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
      <KitHomePageClient locale="en" dict={dict} />
    </>
  );
}
