import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:3000');
if (!['localhost', '127.0.0.1'].includes(origin.hostname)) throw new Error('Use a local preview.');
const widths = [390, 1440, 3840];
const results = [];
for (const width of widths) {
  for (const scheme of ['light', 'dark', 'off']) {
    const browser = await chromium.launch({
      executablePath: process.env.NX_CHROMIUM_PATH,
      args: ['--disable-dev-shm-usage'],
    });
    try {
      const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Performance.enable');
      if (scheme === 'off') await page.addInitScript(() => {
        localStorage.setItem('nx-showcase-appearance', JSON.stringify({ theme: 'light', background: 'off' }));
      });
      await page.goto(new URL(scheme === 'off' ? '/' : `/?theme=${scheme}`, origin).href, { waitUntil: 'networkidle' });
      const image = await page.evaluate(async () => {
        const entries = performance.getEntriesByType('resource');
        const resource = entries.find(({ name }) => /nexvary-(day|night)-background-/.test(name));
        if (!resource) return null;
        const element = new Image();
        element.src = resource.name;
        const start = performance.now();
        await element.decode();
        return {
          width: element.naturalWidth,
          height: element.naturalHeight,
          bytes: resource.encodedBodySize,
          requestMs: Math.round(resource.duration),
          warmDecodeMs: Math.round(performance.now() - start),
          rgbaBufferMiB: Number((element.naturalWidth * element.naturalHeight * 4 / 2 ** 20).toFixed(2)),
        };
      });
      if ((scheme === 'off') !== (image === null)) throw new Error(`Unexpected graphic state at ${width}px`);
      const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
      const processes = await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo');
      const resident = await Promise.all(processes.processInfo.filter(({ type }) => type === 'renderer').map(async ({ id }) => {
        const descriptor = await readFile(`/proc/${id}/smaps_rollup`, 'utf8').catch(() => '');
        return Number(/^Pss:\s+(\d+)/m.exec(descriptor)?.[1] ?? 0);
      }));
      results.push({
        viewport: width, scheme, ...image,
        rendererPssMiB: resident.some(Boolean) ? Number((resident.reduce((total, pss) => total + pss, 0) / 1024).toFixed(1)) : null,
        pageTaskMs: Math.round(metrics.TaskDuration * 1000),
        pageLayoutMs: Math.round(metrics.LayoutDuration * 1000),
      });
    } finally {
      await browser.close();
    }
  }
}
process.stdout.write(JSON.stringify(results, null, 2) + '\n');
