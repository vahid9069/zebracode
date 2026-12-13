import { NextConfig } from 'next';

const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');

const config: NextConfig = {
    output: 'export', // این خط حیاتی است: برای هاست بدون Node.js
    ...(rawBasePath ? { basePath: rawBasePath } : {}),
    trailingSlash: true,
    images: {
        unoptimized: true, // هاست استاتیک نمی‌تواند تصاویر را بهینه کند
    },
    typescript: { ignoreBuildErrors: false },
    eslint: { ignoreDuringBuilds: true },
};

export default config;