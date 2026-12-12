'use client';

import React from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { getLocalizedTools, getToolBySlug } from '@/lib/tools';
import { DynamicIcon } from '@/components/DynamicIcon';
import { CrossLinkBanner } from '@/components/CrossLinkBanner';
import { ToolAeoGuide } from '@/components/seo/ToolAeoGuide';
import { ToolReportButton } from '@/components/ToolReportButton';
import { ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';

interface ToolComponentProps {
  locale?: 'fa' | 'en';
  dict?: any;
}

function ToolLoadingSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 animate-pulse space-y-4">
      <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      <div className="h-32 w-full bg-slate-100 dark:bg-slate-800/70 rounded-2xl" />
      <div className="h-10 w-36 bg-slate-200 dark:bg-slate-800 rounded-xl" />
    </div>
  );
}

const dyn = <T extends Record<string, any>>(
  loader: () => Promise<T>,
  exportName: keyof T
) =>
  dynamic<ToolComponentProps>(
    () => loader().then((m) => m[exportName] as React.ComponentType<ToolComponentProps>),
    { ssr: false, loading: () => <ToolLoadingSkeleton /> }
  );

// Lazy-loaded tool components (code-split per tool to keep First Load JS minimal)
const TOOL_COMPONENTS: Record<string, React.ComponentType<ToolComponentProps>> = {
  // زمان و تاریخ
  'age-calculator': dyn(() => import('@/components/tools/AgeCalculator'), 'AgeCalculator'),
  'date-converter': dyn(() => import('@/components/tools/DateConverter'), 'DateConverter'),
  'date-diff': dyn(() => import('@/components/tools/DateDiff'), 'DateDiff'),
  'pregnancy-calculator': dyn(() => import('@/components/tools/PregnancyCalculator'), 'PregnancyCalculator'),
  'timer-stopwatch': dyn(() => import('@/components/tools/TimerStopwatch'), 'TimerStopwatch'),
  'world-clock': dyn(() => import('@/components/tools/WorldClock'), 'WorldClock'),

  // مالی و محاسبات
  'loan-calculator': dyn(() => import('@/components/tools/LoanCalculator'), 'LoanCalculator'),
  'gold-calculator': dyn(() => import('@/components/tools/GoldCalculator'), 'GoldCalculator'),
  'number-to-words': dyn(() => import('@/components/tools/NumberToWords'), 'NumberToWords'),
  'bank-deposit-interest': dyn(() => import('@/components/tools/BankDepositInterest'), 'BankDepositInterest'),
  'severance-calculator': dyn(() => import('@/components/tools/SeveranceCalculator'), 'SeveranceCalculator'),
  'salary-tax-calculator': dyn(() => import('@/components/tools/SalaryTaxCalculator'), 'SalaryTaxCalculator'),
  'percentage-calculator': dyn(() => import('@/components/tools/PercentageCalculator'), 'PercentageCalculator'),
  'invoice-generator': dyn(() => import('@/components/tools/InvoiceGenerator'), 'InvoiceGenerator'),
  'unit-converter': dyn(() => import('@/components/tools/UnitConverter'), 'UnitConverter'),
  'toman-rial-converter': dyn(() => import('@/components/tools/TomanRialConverter'), 'TomanRialConverter'),
  'gharzolhasaneh-loan': dyn(() => import('@/components/tools/GharzolhasanehLoan'), 'GharzolhasanehLoan'),
  'rent-mortgage-converter': dyn(() => import('@/components/tools/RentMortgageConverter'), 'RentMortgageConverter'),
  'cheque-maturity': dyn(() => import('@/components/tools/ChequeMaturity'), 'ChequeMaturity'),
  'iran-bank-card': dyn(() => import('@/components/tools/IranBankCard'), 'IranBankCard'),
  'vat-calculator': dyn(() => import('@/components/tools/VatCalculator'), 'VatCalculator'),
  'compound-interest': dyn(() => import('@/components/tools/CompoundInterest'), 'CompoundInterest'),
  'gpa-calculator': dyn(() => import('@/components/tools/GpaCalculator'), 'GpaCalculator'),
  'bill-splitter': dyn(() => import('@/components/tools/BillSplitter'), 'BillSplitter'),

  // تصویر و گرافیک
  'image-compressor': dyn(() => import('@/components/tools/ImageCompressor'), 'ImageCompressor'),
  'image-resizer': dyn(() => import('@/components/tools/ImageResizer'), 'ImageResizer'),
  'circle-avatar': dyn(() => import('@/components/tools/CircleAvatar'), 'CircleAvatar'),
  'image-converter': dyn(() => import('@/components/tools/ImageConverter'), 'ImageConverter'),
  'image-blur': dyn(() => import('@/components/tools/ImageBlur'), 'ImageBlur'),
  'color-picker-image': dyn(() => import('@/components/tools/ColorPickerImage'), 'ColorPickerImage'),
  'image-crop': dyn(() => import('@/components/tools/ImageCrop'), 'ImageCrop'),
  'image-watermark': dyn(() => import('@/components/tools/ImageWatermark'), 'ImageWatermark'),
  'image-merge': dyn(() => import('@/components/tools/ImageMerge'), 'ImageMerge'),
  'audio-compressor': dyn(() => import('@/components/tools/AudioCompressor'), 'AudioCompressor'),

  // متن و نگارش
  'persian-editor': dyn(() => import('@/components/tools/PersianEditor'), 'PersianEditor'),
  'word-counter': dyn(() => import('@/components/tools/WordCounter'), 'WordCounter'),
  'remove-duplicate-lines': dyn(() => import('@/components/tools/RemoveDuplicateLines'), 'RemoveDuplicateLines'),
  'alphabetical-sort': dyn(() => import('@/components/tools/AlphabeticalSort'), 'AlphabeticalSort'),
  'clean-text-lines': dyn(() => import('@/components/tools/CleanTextLines'), 'CleanTextLines'),
  'finglish-converter': dyn(() => import('@/components/tools/FinglishConverter'), 'FinglishConverter'),
  'lorem-generator': dyn(() => import('@/components/tools/LoremGenerator'), 'LoremGenerator'),
  'case-converter': dyn(() => import('@/components/tools/CaseConverter'), 'CaseConverter'),
  'persian-number-converter': dyn(() => import('@/components/tools/PersianNumberConverter'), 'PersianNumberConverter'),

  // اسناد و PDF
  'pdf-merge': dyn(() => import('@/components/tools/PdfMerge'), 'PdfMerge'),
  'images-to-pdf': dyn(() => import('@/components/tools/ImagesToPdf'), 'ImagesToPdf'),
  'pdf-split': dyn(() => import('@/components/tools/PdfSplit'), 'PdfSplit'),
  'pdf-rotate': dyn(() => import('@/components/tools/PdfRotate'), 'PdfRotate'),
  'pdf-watermark': dyn(() => import('@/components/tools/PdfWatermark'), 'PdfWatermark'),
  'signature-pad': dyn(() => import('@/components/tools/SignaturePad'), 'SignaturePad'),

  // کاربردی و روزمره
  'qr-generator': dyn(() => import('@/components/tools/QrGenerator'), 'QrGenerator'),
  'barcode-generator': dyn(() => import('@/components/tools/BarcodeGenerator'), 'BarcodeGenerator'),
  'whatsapp-link-generator': dyn(() => import('@/components/tools/WhatsappLinkGenerator'), 'WhatsappLinkGenerator'),
  'social-counter': dyn(() => import('@/components/tools/SocialCounter'), 'SocialCounter'),
  'bmi-calculator': dyn(() => import('@/components/tools/BmiCalculator'), 'BmiCalculator'),
  'calorie-calculator': dyn(() => import('@/components/tools/CalorieCalculator'), 'CalorieCalculator'),
  'water-intake': dyn(() => import('@/components/tools/WaterIntake'), 'WaterIntake'),
  'blood-type': dyn(() => import('@/components/tools/BloodType'), 'BloodType'),
  'password-generator': dyn(() => import('@/components/tools/PasswordGenerator'), 'PasswordGenerator'),
  'national-code': dyn(() => import('@/components/tools/NationalCode'), 'NationalCode'),
  'random-picker': dyn(() => import('@/components/tools/RandomPicker'), 'RandomPicker'),
  'random-number': dyn(() => import('@/components/tools/RandomNumber'), 'RandomNumber'),
  'coin-dice': dyn(() => import('@/components/tools/CoinDice'), 'CoinDice'),
  'iran-plate-lookup': dyn(() => import('@/components/tools/IranPlateLookup'), 'IranPlateLookup'),
  'fuel-consumption': dyn(() => import('@/components/tools/FuelConsumption'), 'FuelConsumption'),
  'qr-scanner': dyn(() => import('@/components/tools/QrScanner'), 'QrScanner'),
  'sleep-calculator': dyn(() => import('@/components/tools/SleepCalculator'), 'SleepCalculator'),

  // جدول و داده
  'table-builder': dyn(() => import('@/components/tools/TableBuilder'), 'TableBuilder'),
  'html-table-to-excel': dyn(() => import('@/components/tools/HtmlTableToExcel'), 'HtmlTableToExcel'),
  'csv-viewer': dyn(() => import('@/components/tools/CsvViewer'), 'CsvViewer'),
  'markdown-table': dyn(() => import('@/components/tools/MarkdownTable'), 'MarkdownTable'),
  'text-table': dyn(() => import('@/components/tools/TextTable'), 'TextTable'),

  // پک اسناد و PDF
  'pdf-to-images': dyn(() => import('@/components/tools/PdfToolsPack'), 'PdfToImages'),
  'pdf-page-numbers': dyn(() => import('@/components/tools/PdfToolsPack'), 'PdfPageNumbers'),
  'text-to-pdf': dyn(() => import('@/components/tools/PdfToolsPack'), 'TextToPdf'),
  'pdf-reorder': dyn(() => import('@/components/tools/PdfToolsPack'), 'PdfReorder'),
  'pdf-text-extractor': dyn(() => import('@/components/tools/PdfToolsPack'), 'PdfTextExtractor'),

  // پک تصویر و ویدیو
  'id-photo-sheet': dyn(() => import('@/components/tools/ImageMediaPack'), 'IdPhotoSheet'),
  'image-exif-remover': dyn(() => import('@/components/tools/ImageMediaPack'), 'ImageExifRemover'),
  'image-filters': dyn(() => import('@/components/tools/ImageMediaPack'), 'ImageFilters'),
  'image-effects': dyn(() => import('@/components/tools/ImageMediaPack'), 'ImageEffects'),
  'photo-collage': dyn(() => import('@/components/tools/ImageMediaPack'), 'PhotoCollage'),
  'image-square-blur': dyn(() => import('@/components/tools/ImageMediaPack'), 'ImageSquareBlur'),
  'image-compare': dyn(() => import('@/components/tools/ImageMediaPack'), 'ImageCompare'),
  'video-frame-capture': dyn(() => import('@/components/tools/ImageMediaPack'), 'VideoFrameCapture'),
  'screen-recorder': dyn(() => import('@/components/tools/ImageMediaPack'), 'ScreenRecorder'),
  'images-to-gif': dyn(() => import('@/components/tools/ImageMediaPack'), 'ImagesToGif'),

  // پک صوت
  'audio-trimmer': dyn(() => import('@/components/tools/AudioToolsPack'), 'AudioTrimmer'),
  'audio-merger': dyn(() => import('@/components/tools/AudioToolsPack'), 'AudioMerger'),
  'audio-speed-volume': dyn(() => import('@/components/tools/AudioToolsPack'), 'AudioSpeedVolume'),
  'voice-recorder': dyn(() => import('@/components/tools/AudioToolsPack'), 'VoiceRecorder'),
  'ambient-noise': dyn(() => import('@/components/tools/AudioToolsPack'), 'AmbientNoise'),

  // پک مالی و حقوقی ایران
  'profit-loss-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'ProfitLossCalculator'),
  'real-estate-commission': dyn(() => import('@/components/tools/FinanceIranPack'), 'RealEstateCommission'),
  'inflation-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'InflationCalculator'),
  'home-renovation-calc': dyn(() => import('@/components/tools/FinanceIranPack'), 'HomeRenovationCalc'),
  'profit-margin-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'ProfitMarginCalculator'),
  'size-converter': dyn(() => import('@/components/tools/FinanceIranPack'), 'SizeConverter'),
  'loan-comparison': dyn(() => import('@/components/tools/FinanceIranPack'), 'LoanComparison'),
  'scientific-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'ScientificCalculator'),
  'inheritance-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'InheritanceCalculator'),
  'mehrieh-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'MehriehCalculator'),
  'diyeh-calculator': dyn(() => import('@/components/tools/FinanceIranPack'), 'DiyehCalculator'),
  'volumetric-weight': dyn(() => import('@/components/tools/FinanceIranPack'), 'VolumetricWeight'),
  'installment-rate-calc': dyn(() => import('@/components/tools/FinanceIranPack'), 'InstallmentRateCalc'),

  // پک دانشجویی، اداری و خانه
  'exam-percentage': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'ExamPercentage'),
  'resume-builder': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'ResumeBuilder'),
  'weekly-schedule': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'WeeklySchedule'),
  'receipt-generator': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'ReceiptGenerator'),
  'business-card-maker': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'BusinessCardMaker'),
  'flashcards': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'Flashcards'),
  'cooking-converter': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'CookingConverter'),
  'electricity-calculator': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'ElectricityCalculator'),
  'ac-btu-calculator': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'AcBtuCalculator'),
  'tv-distance-calc': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'TvDistanceCalc'),
  'ring-size-calculator': dyn(() => import('@/components/tools/StudentOfficeHomePack'), 'RingSizeCalculator'),

  // پک متن، زمان و سلامت
  'speech-to-text': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'SpeechToText'),
  'find-and-replace': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'FindAndReplace'),
  'morse-code': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'MorseCode'),
  'fancy-text-generator': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'FancyTextGenerator'),
  'keyword-density': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'KeywordDensity'),
  'contact-extractor': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'ContactExtractor'),
  'keyboard-layout-fixer': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'KeyboardLayoutFixer'),
  'pomodoro-timer': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'PomodoroTimer'),
  'countdown-timer': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'CountdownTimer'),
  'work-hours-calculator': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'WorkHoursCalculator'),
  'quick-notes': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'QuickNotes'),
  'body-fat-calculator': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'BodyFatCalculator'),
  'weight-goal-calculator': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'WeightGoalCalculator'),
  'heart-rate-zones': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'HeartRateZones'),
  'color-blind-test': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'ColorBlindTest'),
  'breathing-timer': dyn(() => import('@/components/tools/TextTimeHealthPack'), 'BreathingTimer'),

  // پک شبکه اجتماعی، جغرافیا و سخت‌افزار
  'instagram-line-break': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'InstagramLineBreak'),
  'quote-card-maker': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'QuoteCardMaker'),
  'instagram-engagement': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'InstagramEngagement'),
  'chart-maker': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'ChartMaker'),
  'gdrive-direct-link': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'GdriveDirectLink'),
  'social-link-builder': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'SocialLinkBuilder'),
  'area-code-lookup': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'AreaCodeLookup'),
  'iran-city-distance': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'IranCityDistance'),
  'gps-converter': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'GpsConverter'),
  'mic-webcam-tester': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'MicWebcamTester'),
  'typing-speed-test': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'TypingSpeedTest'),
  'keyboard-mouse-tester': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'KeyboardMouseTester'),
  'dead-pixel-test': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'DeadPixelTest'),
  'refresh-rate-test': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'RefreshRateTest'),
  'stereo-sound-test': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'StereoSoundTest'),
  'device-screen-info': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'DeviceScreenInfo'),
  'travel-packing-list': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'TravelPackingList'),
  'spin-the-wheel': dyn(() => import('@/components/tools/SocialGeoHardwarePack'), 'SpinTheWheel'),

  // پک فایل، ریاضی و مالی تکمیلی
  'image-to-text-ocr': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'ImageToTextOcr'),
  'zip-tool': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'ZipTool'),
  'subtitle-shifter': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'SubtitleShifter'),
  'social-security-calc': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'SocialSecurityCalc'),
  'late-payment-penalty': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'LatePaymentPenalty'),
  'housing-loan-calc': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'HousingLoanCalc'),
  'break-even-calculator': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'BreakEvenCalculator'),
  'salary-converter': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'SalaryConverter'),
  'quadratic-solver': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'QuadraticSolver'),
  'geometry-calculator': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'GeometryCalculator'),
  'statistics-calculator': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'StatisticsCalculator'),
  'prime-gcd-lcm': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'PrimeGcdLcm'),
  'fraction-calculator': dyn(() => import('@/components/tools/FilesMathFinancePack'), 'FractionCalculator'),

  // پک سلامت، طراحی و سرگرمی تکمیلی
  'ovulation-calculator': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'OvulationCalculator'),
  'macro-calculator': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'MacroCalculator'),
  'hearing-frequency-test': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'HearingFrequencyTest'),
  'pet-age-calculator': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'PetAgeCalculator'),
  'text-to-speech': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'TextToSpeech'),
  'meme-generator': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'MemeGenerator'),
  'color-palette-maker': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'ColorPaletteMaker'),
  'letter-avatar-maker': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'LetterAvatarMaker'),
  'username-generator': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'UsernameGenerator'),
  'hijri-date-converter': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'HijriDateConverter'),
  'meeting-time-planner': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'MeetingTimePlanner'),
  'reaction-time-test': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'ReactionTimeTest'),
  'memory-number-test': dyn(() => import('@/components/tools/HealthDesignFunPack'), 'MemoryNumberTest'),
};

interface KitToolPageClientProps {
  toolSlug: string;
  locale?: 'fa' | 'en';
  dict?: any;
}

export function KitToolPageClient({ toolSlug, locale = 'fa', dict }: KitToolPageClientProps) {
  const isEn = locale === 'en';
  const tool = getToolBySlug(toolSlug, dict);

  if (!tool) {
    return (
      <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-4">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">
          {isEn ? 'Tool Not Found' : 'ابزار مورد نظر پیدا نشد'}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isEn ? 'The requested utility does not exist or may have been moved.' : 'ابزار درخواستی وجود ندارد یا ممکن است آدرس آن تغییر کرده باشد.'}
        </p>
        <Link
          href={isEn ? '/en/' : '/'}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
        >
          {isEn ? 'Back to Home' : 'بازگشت به صفحه اصلی'}
        </Link>
      </div>
    );
  }

  const ToolComponent = TOOL_COMPONENTS[tool.slug];
  const relatedTools = getLocalizedTools(dict)
    .filter((candidate) => candidate.category === tool.category && candidate.slug !== tool.slug)
    .slice(0, 6);
  const baseHref = isEn ? '/en' : '';

  return (
    <div className="space-y-6">
      {/* برِدکرامب سمانتیک */}
      <nav aria-label={isEn ? 'Breadcrumb' : 'مسیر صفحه'}>
        <ol className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <li>
            <Link href={isEn ? '/en/' : '/'} className="hover:text-blue-600 transition-colors inline-flex items-center gap-1">
              {isEn ? <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> : <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
              {dict?.common?.siteName || (isEn ? 'ZebraCode Kit' : 'جعبه‌ابزار عمومی')}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-slate-800 dark:text-slate-200 font-medium">
            {tool.title}
          </li>
        </ol>
      </nav>

      {/* هدر ابزار */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/30 shrink-0">
            <DynamicIcon name={tool.icon} className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {tool.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {tool.shortDescription}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-xs font-medium self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          {isEn ? '100% Client-Side Private Processing' : 'پردازش امن در مرورگر شما'}
        </div>
      </div>

      {/* کامپوننت تعاملی ابزار */}
      <div className="pt-2">
        {ToolComponent ? (
          <ToolComponent locale={locale} dict={dict} />
        ) : (
          <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8">
            <h2 className="text-lg font-bold">{isEn ? 'Tool Under Development' : 'ابزار در حال تکمیل'}</h2>
          </div>
        )}
      </div>

      {/* بنر لینک هوشمند به ابزارهای برنامه‌نویسی */}
      <CrossLinkBanner slug={tool.slug} locale={locale} />

      {/* دکمه گزارش خطا یا پیشنهاد برای این ابزار */}
      <ToolReportButton site="kit" toolSlug={tool.slug} toolTitle={tool.title} locale={locale} />

      {/* ابزارهای مرتبط (لینک‌سازی داخلی قوی برای SEO و کشف بهتر) */}
      {relatedTools.length > 0 && (
        <section
          aria-labelledby="related-tools-heading"
          className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h2 id="related-tools-heading" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {dict?.common?.relatedTools || (isEn ? 'Related Tools' : 'ابزارهای مرتبط')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {relatedTools.map((item) => (
              <Link
                key={item.slug}
                href={`${baseHref}/${item.slug}/`}
                className="group flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <DynamicIcon name={item.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                    {item.shortDescription}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* بخش بهینه‌سازی موتورهای پاسخگو (AEO / GEO / Schema.org FAQ, Breadcrumb & WebApp) */}
      <ToolAeoGuide tool={tool} locale={locale} />
    </div>
  );
}
