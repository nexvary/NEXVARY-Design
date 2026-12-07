# Accessibility and performance review

## Inspected interactions

The review covered the visible focus indicator and skip target, modal focus containment and return, the disclosure-driven chart data table, native field labels and validation messages, and the order and placement of navigation in English and Arabic. The brand baselines show the two themes and the Arabic mobile About view. The keyboard and DOM checks use named roles, and Axe samples the interactive regions. These observations provide evidence for the reviewed behavior. The manual accessibility assessment below records representative screen-reader speech. Physical low-memory device qualification remains separate.

The data table now exposes a named keyboard-scrollable region only when it overflows. At 390 CSS pixels, the keyboard moved the horizontal scroll position and focus remained visible. The Arabic version used the expected table and region names. At 1440 CSS pixels, the fitted table no longer added a scroll-region tab stop. The tests preserve the table's own accessible name.

## Runtime sample

The Chromium lab script uses 4× CPU throttling and a constrained network profile of 60 ms latency and 750 kB/s download. The static local HTTP server served identity-encoded files. Navigation timing, engine scheduling and resource numbers vary with browsers and devices.

| Viewport and direction | Initial JS bytes | Additional chart JS bytes | Additional chart CSS bytes | Total task / layout ms | JS heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390 px Arabic RTL | 262,748 | 508,139 | 988 | 1,844 / 320 | 7.9 MiB |
| 1440 px English LTR | 262,748 | 508,139 | 988 | 1,399 / 125 | 8.0 MiB |

The chart route issued no chart request during the initial overview load. It loaded its script and stylesheet on navigation. The built entry and chart file were 78,322 and 140,664 bytes after gzip, below their 97,280 and 174,080 byte budgets. The charts chunk remains above the Vite raw-size warning threshold, which should remain visible when evaluating use on slow links. Browser renderer memory for the official backgrounds is recorded separately in [brand verification](BRAND-VISUAL-VERIFICATION.md).

Reproduce with `npm run build`, a local server for `dist`, and `NX_CHROMIUM_PATH=/usr/bin/chromium node scripts/profile-admin.mjs http://127.0.0.1:4186`.

## Manual accessibility assessment

On 7 December 2026, the built showcase was reviewed on Debian 13 with Chromium 156, Orca 48.1 and Speech Dispatcher 0.12.0 with eSpeak NG. The review used the keyboard in a native Chromium window, Orca utterance output, and visual inspection at desktop width and a 420 CSS-pixel window. The review sampled the English and Arabic interfaces.

| Interaction | Observed result |
| --- | --- |
| English overview skip link | Tab visibly outlined the link. Orca announced “Skip to content link”. Enter moved focus to the main content landmark. |
| English navigation search | Ctrl+K focused the search field. Filtering to the chart route and pressing Down announced the result as a link. Enter moved focus to the destination main landmark. Escape returned focus to the search button. |
| Arabic search and narrow drawer | Orca spoke the Arabic search label and the live empty-results message in the regular browser window. The RTL drawer opened on the right. Shift+Tab from Close reached the last link. Tab returned to Close. Escape restored the visible focus indicator to the navigation trigger. |
| Chart data alternative | The plot originally created an unannounced tab stop. After the chart fix, Tab reached “View chart data” directly. Orca announced the expanded state, the Line table, eight rows and three columns, and the Interval and Value column headers. The visual plots remain visible and the table retains the full data. |
| Contrast on sampled surfaces | Signature primary and muted text against the panel measured 17.44:1 and 8.68:1. The focus outline against the raised surface measured 11.84:1. In Enterprise Light the same pairs measured 16.01:1, 7.02:1 and 5.74:1. |

The review covers the recorded reference journeys. Product-specific accessibility, other screen-reader and operating-system combinations, and physical-device performance have independent qualification.
