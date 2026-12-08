import { config } from 'dotenv';
import type { NextConfig } from 'next';

// Single .env at the repo root (Next only reads apps/web/.env by default).
config({ path: '../../.env', quiet: true });

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@agenda/core'],
};

export default nextConfig;
