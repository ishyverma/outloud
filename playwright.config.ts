import { defineConfig } from '@playwright/test';

// Needs Docker, the sandbox images and the database: run `pnpm run setup` first.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 30_000 },
  use: { baseURL: 'http://127.0.0.1:3100', trace: 'retain-on-failure' },
  webServer: {
    command: 'pnpm dev',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: !process.env.CI,
    timeout: 90_000,
    // Lets the judge finish and remove its last container.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
