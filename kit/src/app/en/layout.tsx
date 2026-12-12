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
  title: 'ZebraCode Kit | Free Online Daily & Utility Tools',
  description: '51 fast, client-side, privacy-focused online tools for image compression, PDF merging, QR generation, calculators, and everyday utilities with zero uploads.',
  robots: isIndexable
    ? { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } }
    : { index: false, follow: false },
  alternates: {
    canonical: `${BASE_URL}/en/`,
    languages: {
      'fa-IR': `${BASE_URL}/`,
      en: `${BASE_URL}/en/`,
      'x-default': `${BASE_URL}/`,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'ZebraCode Kit',
    locale: 'en_US',
    alternateLocale: ['fa_IR'],
    url: `${BASE_URL}/en/`,
    title: 'ZebraCode Kit | Free Online Daily & Utility Tools',
    description: '51 fast, client-side, privacy-focused online utilities with 100% local browser processing.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZebraCode Kit — 51 Free Client-Side Utility Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ZebraCode Kit | Free Online Daily & Utility Tools',
    description: '51 fast, client-side, privacy-focused online utilities with 100% local browser processing.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default async function EnRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dict = await getDictionary('en');

  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className="antialiased min-h-screen flex flex-col font-sans">
        <ThemeProvider>
          <Header locale="en" dict={dict} />
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
            {children}
          </main>
          <Footer locale="en" dict={dict} />
        </ThemeProvider>
      </body>
    </html>
  );
}
