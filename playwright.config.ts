import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.NX_CHROMIUM_PATH;
const desktop = { ...devices['Desktop Chrome'] };

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...desktop, launchOptions: { executablePath } } }],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
