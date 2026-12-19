import { defineConfig } from '@playwright/test';

// Open the standalone export directly. No Vite, API, profile, or service worker.
export default defineConfig({
  testDir: '.',
  testMatch: 'study.browser.spec.ts',
  outputDir: '../test-results/study',
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    javaScriptEnabled: false,
    offline: true,
    serviceWorkers: 'block',
  },
});
