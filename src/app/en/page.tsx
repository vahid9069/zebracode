import HomePageClient from '@/components/pages/HomePageClient';
import SiteStructuredData from '@/components/pages/SiteStructuredData';
import { getDictionary } from '@/i18n/getDictionary';
import type { Metadata } from 'next';
import { getLocalizedUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'ZebraCode | Online Developer Tools',
  description: 'Free local-first browser tools for JSON, TypeScript, GraphQL, CSS, JWT, formatting, conversion, and data processing with zero server uploads.',
  alternates: { canonical: getLocalizedUrl('/en'), languages: { 'fa-IR': getLocalizedUrl('/'), en: getLocalizedUrl('/en'), 'x-default': getLocalizedUrl('/') } },
  openGraph: {
    title: 'ZebraCode | Online Developer Tools',
    description: '100+ free local-first browser developer utilities for formatting, conversion, and validation with zero server uploads.',
    url: getLocalizedUrl('/en'),
    siteName: 'ZebraCode',
    locale: 'en_US',
    alternateLocale: ['fa_IR'],
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZebraCode — Browser-First Developer Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ZebraCode | Online Developer Tools',
    description: '100+ free local-first browser developer utilities with zero server uploads.',
    images: ['/og-image.png'],
  },
};

export default async function EnHomePage() {
  const dict = await getDictionary('en');
  
  return <><SiteStructuredData locale="en" name={dict.home.heroHeading} description={dict.home.heroDescription} /><HomePageClient dict={dict} locale="en" /></>;
}
