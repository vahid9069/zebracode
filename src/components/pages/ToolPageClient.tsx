'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { getToolConfig } from "@/components/utils/tools/helper";
import UniversalConverterWorkbench from '@/components/tools/UniversalConverterWorkbench';
import DeveloperUtilityWorkbench from '@/components/tools/DeveloperUtilityWorkbench';
import { getDeveloperTool } from '@/lib/developer-tools';
import { getToolDefinition } from '@/config/tools';
import { ToolReportButton } from '@/components/tools/ToolReportButton';

function ToolSkeleton() {
    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="animate-pulse space-y-4 rounded-2xl border border-border bg-surface p-6">
                <div className="h-7 w-56 rounded-lg bg-surface-inset" />
                <div className="h-44 w-full rounded-xl bg-surface-inset" />
            </div>
        </div>
    );
}

const Converter = dynamic(() => import('@/components/tools/converter'), { ssr: false, loading: () => <ToolSkeleton /> });
const LoremGenerator = dynamic(() => import('@/components/tools/LoremGenerator'), { ssr: false, loading: () => <ToolSkeleton /> });
const PasswordGenerator = dynamic(() => import('@/components/tools/PasswordGenerator'), { ssr: false, loading: () => <ToolSkeleton /> });
const TimestampConverter = dynamic(() => import('@/components/tools/TimestampConverter'), { ssr: false, loading: () => <ToolSkeleton /> });
const DateTimeSuite = dynamic(() => import('@/components/tools/DateTimeSuite'), { ssr: false, loading: () => <ToolSkeleton /> });
const TextDiff = dynamic(() => import('@/components/tools/TextDiff'), { ssr: false, loading: () => <ToolSkeleton /> });
const ImageCompressor = dynamic(() => import('@/components/tools/ImageCompressor'), { ssr: false, loading: () => <ToolSkeleton /> });
const ImageConverter = dynamic(() => import('@/components/tools/ImageConverter'), { ssr: false, loading: () => <ToolSkeleton /> });
const UuidGenerator = dynamic(() => import('@/components/tools/UuidGenerator'), { ssr: false, loading: () => <ToolSkeleton /> });
const HashGenerator = dynamic(() => import('@/components/tools/HashGenerator'), { ssr: false, loading: () => <ToolSkeleton /> });
const CaseConverter = dynamic(() => import('@/components/tools/CaseConverter'), { ssr: false, loading: () => <ToolSkeleton /> });
const SlugGenerator = dynamic(() => import('@/components/tools/SlugGenerator'), { ssr: false, loading: () => <ToolSkeleton /> });

interface ToolPageClientProps {
    toolType: string;
    locale?: 'fa' | 'en';
    dict?: any;
}

export default function ToolPageClient({ toolType, locale = 'fa', dict }: ToolPageClientProps) {
    const baseConfig = getToolConfig(toolType);

    if (!baseConfig) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-xl font-semibold text-text-muted">
                {dict?.common?.toolNotFound || (locale === 'en' ? 'Tool not found' : 'ابزار پیدا نشد')}
            </div>
        );
    }

    const toolTranslation = dict?.tools?.[toolType];

    const config = {
        ...baseConfig,
        title: toolTranslation?.title || baseConfig.title,
        shortDescription: toolTranslation?.shortDescription || baseConfig.shortDescription,
        description: toolTranslation?.description || baseConfig.description,
    };

    const renderDedicatedTool = () => {
        switch (toolType) {
            case 'lorem-generator':
                return <LoremGenerator locale={locale} dict={dict?.tools} />;
            case 'password-generator':
                return <PasswordGenerator />;
            case 'timestamp-converter':
                return <DateTimeSuite />;
            case 'date-diff':
                return <TimestampConverter />;
            case 'text-diff':
                return (
                    <TextDiff
                        locale={locale}
                        title={config.title || (locale === 'fa' ? 'مقایسه‌گر متن و سورس کد (Text Diff)' : 'Text and Source Code Diff Checker')}
                        description={config.description || (locale === 'fa'
                            ? 'مقایسهٔ زنده و دقیق دو متن یا سورس‌کد با تفکیک تغییرات خط‌به‌خط، کلمه‌ای و کاراکتری. کاملاً در مرورگر و بدون ارسال داده به سرور.'
                            : 'Compare two texts or source files live with line, word, and character-level changes. Runs entirely in your browser; no data is sent to a server.')}
                    />
                );
            case 'image-compressor':
                return <ImageCompressor locale={locale} dict={dict} />;
            case 'image-converter':
                return <ImageConverter locale={locale} dict={dict} />;
            case 'uuid-generator':
                return <UuidGenerator locale={locale} dict={dict} />;
            case 'hash-generator':
                return <HashGenerator locale={locale} dict={dict} />;
            case 'case-converter':
                return <CaseConverter locale={locale} dict={dict} />;
            case 'slug-generator':
                return <SlugGenerator locale={locale} dict={dict} />;
            default:
                return null;
        }
    };

    const dedicatedTool = renderDedicatedTool();
    if (dedicatedTool) {
        return (
            <div className="min-h-screen bg-background text-foreground">
                {dedicatedTool}
                <ToolReportButton toolSlug={toolType} toolTitle={config.title} locale={locale} />
            </div>
        );
    }

    const developerTool = getDeveloperTool(toolType);
    if (developerTool && dict?.developerTools?.[toolType] && dict?.developerUi) {
        return (
            <>
                <DeveloperUtilityWorkbench
                    tool={developerTool}
                    copy={dict.developerTools[toolType]}
                    locale={locale}
                    ui={dict.developerUi}
                />
                <ToolReportButton toolSlug={toolType} toolTitle={config.title} locale={locale} />
            </>
        );
    }

    const slug = config.href.split('/').filter(Boolean).pop() || toolType;
    const toolDefinition = getToolDefinition(slug);
    if (toolDefinition) {
        return (
            <>
                <UniversalConverterWorkbench
                    tool={toolDefinition}
                    locale={locale}
                    title={config.title}
                    description={config.description}
                    category={dict?.categories?.[toolDefinition.category] || toolDefinition.category}
                />
                <ToolReportButton toolSlug={slug} toolTitle={config.title} locale={locale} />
            </>
        );
    }

    return (
        <>
            <Converter config={config} locale={locale} />
            <ToolReportButton toolSlug={toolType} toolTitle={config.title} locale={locale} />
        </>
    );
}
