import { defineConfig } from '@playwright/test';

const port = process.env.E2E_PORT ?? '4310';

// APP_DIR picks the folder with the app to test: the new build in out/, or any older copy.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 15_000, // see freshBrowser in e2e/app.ts before making it longer
  expect: { timeout: 4_000 },
  reporter: 'list',
  use: {
    actionTimeout: 4_000,
    baseURL: `http://localhost:${port}`,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    contextOptions: { reducedMotion: 'reduce' }, // motion.spec.ts turns it on again
  },
  projects: [
    { name: 'chrome', use: { channel: 'chrome' } },
    { name: 'webkit', use: { browserName: 'webkit' }, grepInvert: /@touch/ }, // only Chrome can be sent real finger movements
  ],
  webServer: { command: 'node e2e/serve.mjs', url: `http://127.0.0.1:${port}/`, env: { E2E_PORT: port, APP_DIR: process.env.APP_DIR ?? 'out' } },
});
