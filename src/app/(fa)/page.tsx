import HomePageClient from '@/components/pages/HomePageClient';
import SiteStructuredData from '@/components/pages/SiteStructuredData';
import { getDictionary } from '@/i18n/getDictionary';
import type { Metadata } from 'next';
import { getLocalizedUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'زبرا کد | ابزارهای آنلاین برنامه‌نویسی',
  description: 'مجموعه‌ای رایگان از ۱۰۰+ ابزار آنلاین برنامه‌نویسی با پردازش محلی در مرورگر برای تبدیل، فرمت و اعتبارسنجی داده بدون ارسال به سرور.',
  alternates: { canonical: getLocalizedUrl('/'), languages: { 'fa-IR': getLocalizedUrl('/'), en: getLocalizedUrl('/en'), 'x-default': getLocalizedUrl('/') } },
  openGraph: {
    title: 'زبرا کد | ابزارهای آنلاین برنامه‌نویسی',
    description: 'مجموعه‌ای رایگان از ۱۰۰+ ابزار آنلاین برنامه‌نویسی با پردازش ۱۰۰٪ محلی در مرورگر بدون ارسال داده به سرور.',
    url: getLocalizedUrl('/'),
    siteName: 'ZebraCode',
    locale: 'fa_IR',
    alternateLocale: ['en_US'],
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZebraCode — Browser-First Developer Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'زبرا کد | ابزارهای آنلاین برنامه‌نویسی',
    description: 'مجموعه‌ای رایگان از ۱۰۰+ ابزار آنلاین برنامه‌نویسی با پردازش محلی در مرورگر.',
    images: ['/og-image.png'],
  },
};

export default async function FaHomePage() {
  const dict = await getDictionary('fa');
  
  // ارسال بخش home از دیکشنری به کلاینت کامپوننت
  return <><SiteStructuredData locale="fa" name={dict.home.heroHeading} description={dict.home.heroDescription} /><HomePageClient dict={dict} locale="fa" /></>;
}
