import AboutView from '@/components/pages/AboutView';
import SiteStructuredData from '@/components/pages/SiteStructuredData';
import { getDictionary } from '@/i18n/getDictionary';
import type { Metadata } from 'next';
import { getLocalizedUrl } from '@/lib/seo';

export const metadata: Metadata = {
    title: 'About Us - ZebraCode',
    description: 'Learn about ZebraCode and its free online developer tools.',
    alternates: { canonical: getLocalizedUrl('/en/about'), languages: { 'fa-IR': getLocalizedUrl('/about'), en: getLocalizedUrl('/en/about'), 'x-default': getLocalizedUrl('/about') } },
    openGraph: {
        title: 'About Us - ZebraCode',
        description: 'Learn about ZebraCode and its free online developer tools.',
        url: getLocalizedUrl('/en/about'),
        siteName: 'ZebraCode',
        locale: 'en_US',
        type: 'website',
        images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZebraCode' }],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'About Us - ZebraCode',
        description: 'Learn about ZebraCode and its free online developer tools.',
        images: ['/og-image.png'],
    },
};

export default async function EnAboutPage() {
    // خواندن دیکشنری در زمان Build
    const dict = await getDictionary('en');
    
    // ارسال دیتای ترجمه‌شده به کامپوننت مشترک
    return <>
        <SiteStructuredData
            locale="en"
            path="/en/about"
            name="About Us - ZebraCode"
            description="Learn about ZebraCode and its free online developer tools."
        />
        <AboutView dict={dict.about} />
    </>;
}