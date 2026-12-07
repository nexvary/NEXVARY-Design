import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests', testMatch: 'full-installed.spec.ts', workers: 1,
  reporter: 'list',
  snapshotPathTemplate: '{testDir}/visual.spec.ts-snapshots/{arg}-{projectName}-{platform}{ext}',
  projects: [{ name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.NX_CHROMIUM_PATH } } }],
  use: { timezoneId: 'UTC', reducedMotion: 'reduce', baseURL: process.env.NX_FULL_URL },
});
