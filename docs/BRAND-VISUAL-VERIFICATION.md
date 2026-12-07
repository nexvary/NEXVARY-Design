# Official brand visual verification

The showcase and the packaged admin shell choose a local rendition by viewport and effective color scheme. Light uses day art and the dark palettes use night art. The state is applied before the React shell is inserted. Contrast settings remove the background layer and the graphic is static under reduced motion. Generated starters ship the seal with About the Developer, which has English and Arabic alternative text.

## Browser checks and screenshots

`tests/brand.spec.ts` checks widths of 360, 390, 768, 1024, 1440, 1920 and 3840 CSS pixels at device scale 1. It checks the requested rendition, payload, local seal decode, overflow and absence of foreign-origin requests. Additional cases exercise Arabic system switching, intensity persistence, high contrast, reduced motion and sampled Axe checks. The packaged React/Vite consumer checks independent same-origin product overrides in day and night.

The following are real screenshots rendered by the pinned Chromium image:

- [Daytime overview](../tests/visual.spec.ts-snapshots/overview-day-chromium-linux.png)
- [Nighttime overview](../tests/visual.spec.ts-snapshots/overview-desktop-chromium-linux.png)
- [Arabic mobile About the Developer](../tests/visual.spec.ts-snapshots/developer-mobile-rtl-chromium-linux.png)

These verify a locally served app without external artwork or font services. There is no service worker in the showcase, so loading through an unavailable preview server is outside this result.

## Constrained CPU profile

Run the built showcase locally, then run `NX_CHROMIUM_PATH=/usr/bin/chromium node scripts/profile-brand.mjs http://127.0.0.1:3000`. The Linux/Chromium profile uses isolated browser instances, local networking, 4× CDP CPU throttling, 900 CSS pixels of height, device scale 1 and a fresh browser for each observation. PSS is aggregate renderer memory sampled from Linux after the decode check. Expected RGBA allocation is dimensions × four bytes, independent of compression. Reported task time includes the page load, React work and image decode sampling. Decode is a warm-cache probe. Timings are individual observations and vary with device and browser.

| Width | Variant | Encoded bytes | Request ms | Decode ms | RGBA MiB | Renderer PSS MiB | Page task / layout ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 390 | Day | 31,430 | 4 | 21 | 1.50 | 122.6 | 909 / 103 |
| 390 | Night | 25,680 | 6 | 12 | 1.50 | 122.7 | 623 / 78 |
| 390 | Off | 0 | — | — | 0 | 118.1 | 682 / 82 |
| 1440 | Day | 105,882 | 16 | 7 | 9.38 | 134.9 | 892 / 133 |
| 1440 | Night | 91,102 | 8 | 11 | 9.38 | 135.2 | 875 / 155 |
| 1440 | Off | 0 | — | — | 0 | 121.3 | 729 / 134 |
| 3840 | Day | 223,370 | 8 | 463 | 37.50 | 213.3 | 1051 / 157 |
| 3840 | Night | 175,508 | 8 | 559 | 37.50 | 213.6 | 1410 / 122 |
| 3840 | Off | 0 | — | — | 0 | 123.9 | 1021 / 169 |

On the measured run, 4K graphics added about 90 MiB of renderer PSS. The largest rendition is reserved for viewport widths of at least 2561 CSS pixels. Mobile loaded one 768 px rendition, and the off control fetched no background. Physical low-memory devices and full manual WCAG conformance remain F08 qualification work.
