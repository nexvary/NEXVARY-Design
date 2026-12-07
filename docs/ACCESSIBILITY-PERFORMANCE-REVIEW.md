# Accessibility and performance review

## Inspected interactions

The review covered the visible focus indicator and skip target, modal focus containment and return, the disclosure-driven chart data table, native field labels and validation messages, and the order and placement of navigation in English and Arabic. The brand baselines show the two themes and the Arabic mobile About view. The keyboard and DOM checks use named roles, and Axe samples the interactive regions. These observations provide evidence for the reviewed behavior. Screen-reader speech and physical low-memory device qualification remain open for a full WCAG 2.2 AA recommendation.

The data table now exposes a named keyboard-scrollable region only when it overflows. At 390 CSS pixels, the keyboard moved the horizontal scroll position and focus remained visible. The Arabic version used the expected table and region names. At 1440 CSS pixels, the fitted table no longer added a scroll-region tab stop. The tests preserve the table's own accessible name.

## Runtime sample

The Chromium lab script uses 4× CPU throttling and a constrained network profile of 60 ms latency and 750 kB/s download. The static local HTTP server served identity-encoded files. Navigation timing, engine scheduling and resource numbers vary with browsers and devices.

| Viewport and direction | Initial JS bytes | Additional chart JS bytes | Additional chart CSS bytes | Total task / layout ms | JS heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390 px Arabic RTL | 262,748 | 508,139 | 988 | 1,844 / 320 | 7.9 MiB |
| 1440 px English LTR | 262,748 | 508,139 | 988 | 1,399 / 125 | 8.0 MiB |

The chart route issued no chart request during the initial overview load. It loaded its script and stylesheet on navigation. The built entry and chart file were 78,322 and 140,664 bytes after gzip, below their 97,280 and 174,080 byte budgets. The charts chunk remains above the Vite raw-size warning threshold, which should remain visible when evaluating use on slow links. Browser renderer memory for the official backgrounds is recorded separately in [brand verification](BRAND-VISUAL-VERIFICATION.md).

Reproduce with `npm run build`, a local server for `dist`, and `NX_CHROMIUM_PATH=/usr/bin/chromium node scripts/profile-admin.mjs http://127.0.0.1:4186`.
