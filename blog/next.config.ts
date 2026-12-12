import type { NextConfig } from 'next';
import path from 'node:path';

const isProd = process.env.NODE_ENV === 'production';

const rawBasePath = process.env.NEXT_PUBLIC_BLOG_BASE_PATH;
const basePath = rawBasePath === undefined
    ? '/blog'
    : (() => {
        const trimmed = rawBasePath.trim().replace(/\/+$/, '');
        if (!trimmed || trimmed === '/') return '';
        return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    })();

const config: NextConfig = {
    ...(isProd ? { output: 'export' } : {}),
    ...(basePath ? { basePath } : {}),
    trailingSlash: true,
    images: { unoptimized: true },
    // This is its own app; never share the parent app's .next folder or lockfile root.
    outputFileTracingRoot: path.resolve(__dirname),
};

export default config;
