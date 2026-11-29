import type { NextConfig } from 'next';
import routes from './reference/legacy-routes.json';

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  async redirects() { return routes.redirects; },
  async rewrites() { return { beforeFiles: routes.rewrites }; },
  async headers() {
    return [{ source: '/payment/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] }];
  },
};

export default config;
