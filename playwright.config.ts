import { defineConfig } from '@playwright/test';

// E2E срещу истинската база. Нужни са E2E_PASSWORD и тестовите профили e2e-client@ / e2e-admin@example.test.
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL || 'http://localhost:3100', locale: 'bg-BG', timezoneId: 'Europe/Sofia', trace: 'off' },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: 'npm run start -- -p 3100', port: 3100, reuseExistingServer: true, timeout: 120_000 },
});
