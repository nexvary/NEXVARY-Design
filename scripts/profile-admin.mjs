import { chromium } from '@playwright/test';

const target = new URL(process.argv[2] ?? 'http://127.0.0.1:4186');
if (!['localhost', '127.0.0.1'].includes(target.hostname)) throw new Error('Use a local preview.');
const browser = await chromium.launch({ executablePath: process.env.NX_CHROMIUM_PATH });
const output = [];
try {
  for (const [locale, width] of [['ar', 390], ['en', 1440]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage();
      await page.addInitScript((language) => {
        localStorage.setItem('nx-showcase-locale', language);
        window.nxLongTasks = [];
        if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
          new PerformanceObserver(({ getEntries }) => {
            window.nxLongTasks.push(...getEntries().map(({ duration }) => Math.round(duration)));
          }).observe({ type: 'longtask', buffered: true });
        }
      }, locale);
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Performance.enable');
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 60, downloadThroughput: 750_000, uploadThroughput: 250_000,
      });

      const measurements = (after = 0) => page.evaluate((start) => {
        const entries = performance.getEntriesByType('resource').filter((entry) => entry.startTime >= start);
        return {
          javascriptBytes: entries.filter((resource) => new URL(resource.name).pathname.endsWith('.js'))
            .reduce((total, resource) => total + resource.encodedBodySize, 0),
          chartAssets: entries.filter((resource) => /chart-preview-/.test(resource.name))
            .map((resource) => Math.round(resource.encodedBodySize)),
          longTasksMs: window.nxLongTasks ?? [],
        };
      }, after);

      await page.goto(new URL('/?theme=light', target).href, { waitUntil: 'networkidle' });
      const initial = await measurements();
      if (initial.chartAssets.length) throw new Error('Chart route loaded before navigation.');
      const chartStart = await page.evaluate(() => performance.now());
      await page.evaluate(() => { location.hash = 'charts'; });
      await page.locator('.nx-chart-canvas svg').first().waitFor({ state: 'visible' });
      await page.waitForLoadState('networkidle');
      const chart = await measurements(chartStart);
      const performance = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
      output.push({ locale, width, initial, chart, totalTaskMs: Math.round(performance.TaskDuration * 1000),
        totalLayoutMs: Math.round(performance.LayoutDuration * 1000), usedHeapMiB: Number((performance.JSHeapUsedSize / 2 ** 20).toFixed(1)) });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
