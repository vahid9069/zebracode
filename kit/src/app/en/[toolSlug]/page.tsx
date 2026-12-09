import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TOOLS, getToolBySlug } from '@/lib/tools';
import { KitToolPageClient } from '@/components/pages/KitToolPageClient';
import { getDictionary } from '@/i18n/getDictionary';

interface Props {
  params: Promise<{
    toolSlug: string;
  }>;
}

export async function generateStaticParams() {
  return TOOLS.map((tool) => ({
    toolSlug: tool.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { toolSlug } = await params;
  const dict = await getDictionary('en');
  const tool = getToolBySlug(toolSlug, dict);

  if (!tool) {
    return {
      title: 'Tool Not Found | ZebraCode Kit',
    };
  }

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://kit.zebracode.ir').replace(/\/+$/, '');
  const url = `${baseUrl}/en/${tool.slug}/`;
  const faUrl = `${baseUrl}/${tool.slug}/`;
  const titleWithOnline = /\bonline\b/i.test(tool.title) ? tool.title : `${tool.title} Online`;
  const fullDescription = tool.shortDescription.length < 110
    ? `${tool.shortDescription} Free, instant, and 100% private client-side processing in your browser.`
    : tool.shortDescription;

  return {
    title: `${titleWithOnline} | ZebraCode Kit`,
    description: fullDescription,
    alternates: {
      canonical: url,
      languages: {
        'fa-IR': faUrl,
        en: url,
        'x-default': faUrl,
      },
    },
    openGraph: {
      title: `${titleWithOnline} & Free | ZebraCode Kit`,
      description: fullDescription,
      url,
      siteName: 'ZebraCode Kit',
      type: 'website',
      locale: 'en_US',
      alternateLocale: ['fa_IR'],
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${titleWithOnline} — ZebraCode Kit` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${titleWithOnline} | ZebraCode Kit`,
      description: fullDescription,
      images: ['/og-image.png'],
    },
  };
}

export default async function EnToolPage({ params }: Props) {
  const { toolSlug } = await params;
  const dict = await getDictionary('en');
  const tool = getToolBySlug(toolSlug, dict);

  if (!tool) {
    notFound();
  }

  return <KitToolPageClient toolSlug={toolSlug} locale="en" dict={dict} />;
}
