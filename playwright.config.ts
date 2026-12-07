import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.NX_CHROMIUM_PATH;
const snapshotRoot = process.env.NX_SNAPSHOT_ROOT;
const desktop = { ...devices['Desktop Chrome'] };
const port = Number(process.env.NX_TEST_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  testIgnore: '**/full-installed.spec.ts',
  snapshotPathTemplate: snapshotRoot ? `${snapshotRoot}/{arg}-{projectName}-{platform}{ext}` : undefined,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...desktop, launchOptions: { executablePath } } },
    ...(process.env.NX_BROWSER_MATRIX === '1' ? [
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
      { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    ] : []),
  ],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
