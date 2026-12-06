import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.NX_CHROMIUM_PATH;
const desktop = { ...devices['Desktop Chrome'] };
const port = Number(process.env.NX_TEST_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...desktop, launchOptions: { executablePath } } }],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
