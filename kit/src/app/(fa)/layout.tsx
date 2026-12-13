import type { Metadata } from 'next';
import '@/app/globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getDictionary } from '@/i18n/getDictionary';

const isIndexable = process.env.NEXT_PUBLIC_KIT_INDEXABLE !== 'false';
const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'https://kit.zebracode.ir').replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: 'زبراکد کیت | جعبه ابزار آنلاین عمومی و محاسباتی',
  description: 'مجموعه ۵۱ ابزار آنلاین، رایگان و امن شامل فشرده‌سازی عکس، تبدیل تاریخ، محاسبه وام، ویراستار متن فارسی، QR کد ساز و ادغام PDF بدون ارسال فایل به سرور.',
  robots: isIndexable
    ? { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } }
    : { index: false, follow: false },
  alternates: {
    canonical: `${BASE_URL}/`,
    languages: {
      'fa-IR': `${BASE_URL}/`,
      en: `${BASE_URL}/en/`,
      'x-default': `${BASE_URL}/`,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'زبراکد کیت | ZebraCode Kit',
    locale: 'fa_IR',
    alternateLocale: ['en_US'],
    url: `${BASE_URL}/`,
    title: 'زبراکد کیت | جعبه ابزار آنلاین عمومی و محاسباتی',
    description: 'مجموعه ۵۱ ابزار آنلاین، رایگان و امن با پردازش ۱۰۰٪ در مرورگر و بدون ارسال فایل به سرور.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZebraCode Kit — 51 Free Client-Side Utility Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'زبراکد کیت | جعبه ابزار آنلاین عمومی و محاسباتی',
    description: 'مجموعه ۵۱ ابزار آنلاین، رایگان و امن با پردازش ۱۰۰٪ در مرورگر.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default async function FaRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dict = await getDictionary('fa');
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');
  const fontUrl = `${basePath}/fonts/IRANSansWeb.woff2`;

  return (
    <html lang="fa-IR" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preload" href={fontUrl} as="font" type="font/woff2" crossOrigin="anonymous" />
        <style dangerouslySetInnerHTML={{ __html: `@font-face{font-family:"IRANSansWeb";src:url("${fontUrl}") format("woff2");font-style:normal;font-weight:400;font-display:swap;}` }} />
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        <ThemeProvider>
          <Header locale="fa" dict={dict} />
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
            {children}
          </main>
          <Footer locale="fa" dict={dict} />
        </ThemeProvider>
      </body>
    </html>
  );
}
