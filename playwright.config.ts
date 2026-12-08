import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4175';

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 90_000,
  expect: { timeout: 50_000 },
  workers: 1,
  outputDir: 'test-results',
  use: {
    baseURL: url,
    browserName: 'chromium',
    viewport: { width: 1440, height: 960 },
    screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH, args: ['--disable-gpu'] },
  },
  webServer: {
    command: 'npm run preview -- --port 4175 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
