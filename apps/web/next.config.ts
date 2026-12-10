import { config } from 'dotenv';
import type { NextConfig } from 'next';
import { applySecretFiles } from './lib/secret-files';

// Single .env at the repo root (Next only reads apps/web/.env by default).
config({ path: '../../.env', quiet: true });
// Secrets can also come from files (NAME_FILE), e.g. the host's secret store.
applySecretFiles(process.env);

const isProd = process.env.NODE_ENV === 'production';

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
          // HTTPS only, for two years. Production only: on http://localhost it would stick in the browser.
          ...(isProd
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
            : []),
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
