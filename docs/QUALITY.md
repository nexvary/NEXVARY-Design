# Quality checks

Use `npm run check:translations`, `npm run build`, `npm run check:budgets`, `npm run test:engine` and `npm run test:browser` for the default verification. Set `NX_BROWSER_MATRIX=1` with Playwright Chromium, Firefox and WebKit installed to run all three browser projects. All network-facing sample journeys use owned local fixtures.

Visual baselines are tied to the Playwright 1.63.0 Linux image. Run `NX_VISUAL=1 npm run test:browser -- --project=chromium tests/visual.spec.ts` in that image. Generate new baseline files only after reviewing the intentional design change. The desktop Overview and mobile Arabic About use a frozen timestamp and reduced motion.

The performance gate measures gzip bytes for the application entry and lazy chart chunk. It does not replace runtime measurements or graphical asset profiling. Browser Axe samples, keyboard and responsive assertions and visual inspection give evidence for specific flows. A formal WCAG 2.2 AA assessment still needs user-agent and assistive technology review.

See the [F08 accessibility and performance review](ACCESSIBILITY-PERFORMANCE-REVIEW.md) for keyboard scroll evidence, lazy chart resource measurements and the exact scope of the manual inspection.
