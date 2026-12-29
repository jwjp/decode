import { defineConfig } from '@playwright/test';

// The port in the test:serve script. It is not Vite's default, which another preview may be using.
const port = 4519;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: `http://127.0.0.1:${port}/decode/`,
    locale: 'en-US',
  },
  projects: [
    // Set PLAYWRIGHT_CHANNEL to msedge or chrome to use an installed browser.
    { name: 'chromium', use: { browserName: 'chromium', channel: process.env.PLAYWRIGHT_CHANNEL || undefined } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  // Tests run against the production build, which has the Content Security Policy.
  webServer: {
    command: 'npm run test:serve',
    url: `http://127.0.0.1:${port}/decode/`,
  },
});
