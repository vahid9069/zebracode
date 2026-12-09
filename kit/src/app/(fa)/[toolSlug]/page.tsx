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
  const dict = await getDictionary('fa');
  const tool = getToolBySlug(toolSlug, dict);

  if (!tool) {
    return {
      title: 'ابزار پیدا نشد | زبراکد کیت',
    };
  }

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://kit.zebracode.ir').replace(/\/+$/, '');
  const url = `${baseUrl}/${tool.slug}/`;
  const enUrl = `${baseUrl}/en/${tool.slug}/`;
  const titleWithOnline = tool.title.includes('آنلاین') ? tool.title : `${tool.title} آنلاین`;
  const fullDescription = tool.shortDescription.length < 110
    ? `${tool.shortDescription} اجرای کاملاً رایگان، سریع و امن در مرورگر بدون نیاز به آپلود فایل روی سرور.`
    : tool.shortDescription;

  return {
    title: `${titleWithOnline} | زبراکد کیت`,
    description: fullDescription,
    alternates: {
      canonical: url,
      languages: {
        'fa-IR': url,
        en: enUrl,
        'x-default': url,
      },
    },
    openGraph: {
      title: `${titleWithOnline} و رایگان | زبراکد کیت`,
      description: fullDescription,
      url,
      siteName: 'زبراکد کیت | ZebraCode Kit',
      type: 'website',
      locale: 'fa_IR',
      alternateLocale: ['en_US'],
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${titleWithOnline} — زبراکد کیت` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${titleWithOnline} | زبراکد کیت`,
      description: fullDescription,
      images: ['/og-image.png'],
    },
  };
}

export default async function ToolPage({ params }: Props) {
  const { toolSlug } = await params;
  const dict = await getDictionary('fa');
  const tool = getToolBySlug(toolSlug, dict);

  if (!tool) {
    notFound();
  }

  return <KitToolPageClient toolSlug={toolSlug} locale="fa" dict={dict} />;
}
