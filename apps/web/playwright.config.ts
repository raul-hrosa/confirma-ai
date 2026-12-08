import { config } from 'dotenv';
import { defineConfig } from '@playwright/test';

config({ path: '../../.env', quiet: true });

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:3000', locale: 'pt-BR', trace: 'retain-on-failure' },
  webServer: {
    command: 'pnpm exec next dev -p 3000',
    url: 'http://localhost:3000/api/health',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
