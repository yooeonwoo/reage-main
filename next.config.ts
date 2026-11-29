import type { NextConfig } from 'next';
import routes from './reference/legacy-routes.json';

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  async redirects() { return routes.redirects; },
  async rewrites() { return { beforeFiles: routes.rewrites }; },
};

export default config;
