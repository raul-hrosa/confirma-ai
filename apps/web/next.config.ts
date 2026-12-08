import { config } from 'dotenv';
import type { NextConfig } from 'next';

// Single .env at the repo root (Next only reads apps/web/.env by default).
config({ path: '../../.env', quiet: true });

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@agenda/core'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Client links carry a secret in the URL: never leak it through the Referer header.
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        source: '/(c|auth|painel)/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
