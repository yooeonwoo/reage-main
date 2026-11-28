import type { NextConfig } from 'next';
import routes from './reference/legacy-routes.json';

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  async redirects() { return routes.redirects; },
  async rewrites() {
    return { beforeFiles: routes.rewrites.map((route) => route.source.startsWith('/product/')
      ? { ...route, destination: route.source.replace('/product/', '/products/') }
      : route) };
  },
};

export default config;
