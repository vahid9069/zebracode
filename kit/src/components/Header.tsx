import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { OptionalAuthButton } from './OptionalAuthButton';
import { Code2 } from 'lucide-react';

interface HeaderProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

export function Header({ locale = 'fa', dict }: HeaderProps) {
  const isEn = locale === 'en';
  const homeHref = isEn ? '/en/' : '/';
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href={homeHref} className="flex items-center gap-2.5" aria-label={isEn ? 'ZebraCode Kit' : 'زبراکد کیت'}>
          <img
            src={`${basePath}/logo-light.png`}
            alt="ZebraCode"
            width={145}
            height={50}
            className="h-10 sm:h-11 lg:h-[50px] w-auto object-contain dark:hidden"
          />
          <img
            src={`${basePath}/logo-dark.png`}
            alt="ZebraCode"
            width={145}
            height={50}
            className="h-10 sm:h-11 lg:h-[50px] w-auto object-contain hidden dark:block"
          />
          <div className="hidden sm:flex flex-col">
            <span className="inline-flex w-fit rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-widest text-blue-600 dark:text-blue-400">
              /kit
            </span>
            <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-none">
              {dict?.common?.siteTagline || (isEn ? 'Daily & Utility Tools' : 'جعبه ابزارهای عمومی و روزمره')}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={isEn ? "https://zebracode.ir/en/" : "https://zebracode.ir/"}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-800 hover:border-blue-500/30 transition-all"
          >
            <Code2 className="w-3.5 h-3.5" />
            {dict?.common?.devToolsLink || (isEn ? 'Developer Tools' : 'ابزارهای برنامه‌نویسی')}
          </a>
          <OptionalAuthButton locale={locale} />
          <LanguageToggle currentLocale={locale} />
          <ThemeToggle locale={locale} />
        </div>
      </div>
    </header>
  );
}
