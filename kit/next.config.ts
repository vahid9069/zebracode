import type { NextConfig } from 'next';

const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');

const nextConfig: NextConfig = {
  output: 'export',
  ...(rawBasePath ? { basePath: rawBasePath } : {}),
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
