# Verification report

## P00 verification

| Check | Reproduction |
| --- | --- |
| Frozen install and strict TypeScript production build | `npm ci --ignore-scripts` followed by `npm run build` from a destination-only archive |
| Chromium interaction and accessibility sampling | `NX_CHROMIUM_PATH=/usr/bin/chromium npm run test:browser` against the production build |
| Git secret scanning | Gitleaks 8.28.0, redacted Git scan over the destination commit history |
| Dependency audit | `npm audit --audit-level=high` |
| Asset provenance | Byte comparison against the allowlisted source commit, passive SVG XML checks and Fontconfig metadata |
| Isolation | Clean archive build, browser network assertions for authentication previews and checks for source host/route references in production artifacts |

The browser suite covers all routes, chart toggles and its data table, filters and Arabic search, locale persistence, read-only authentication previews, local assets and licenses, drawer keyboard behavior and RTL alignment, and responsive widths between 360 and 1920 pixels. Axe checks a desktop overview and sampled mobile RTL views. Full manual accessibility assessment, Firefox and WebKit are future verification work.

Local reference checks used Node.js 24.22.3 and Chromium 156.0.8078.79 on Linux. The P00 Chromium suite had 13 passing tests. Registry audit returned zero vulnerabilities and the redacted secret scan reported zero findings. The clean archive test includes the notices and does not mount or read the source checkout.

## P01 verification

The production build and all 21 Chromium tests passed locally. Eight appearance tests cover the four themes and sampled text contrast, persisted Arabic preferences, system forced colors and reduced motion, the supplied Signature palette, an external product CSS override and the three layout breakpoints. The 13 P00 browser checks also passed against this revision.

## P02 shell verification

TypeScript compilation and the production build passed. Chromium passed all 26 browser tests including five shell-specific tests. These cover persisted desktop compact mode, nested navigation, keyboard search and focus recovery, mock workspace capability filtering, appearance/profile/notification controls and feedback when fullscreen is refused. The mobile RTL interaction and sampled Axe checks also passed. Fullscreen success and further independent host/router fixture coverage are still open in the acceptance matrix.

## Supplemental identity and clock

The production build and all 30 Chromium tests passed. Dedicated tests verified the approved links and absence of unsolicited remote requests, clipboard feedback, Arabic direction, ticking and persisted clock preferences, rejection of invalid/stale optional server samples, and automatic theme and graphic-intensity settings. The About page loads in a separate 4.60 kB JavaScript chunk (1.83 kB gzip). Graphic-asset performance is pending the actual approved files. The timestamp sample test uses synthetic inputs.

## Supplemental diagnostics

The static build, 32 Chromium browser tests and four Node engine tests passed. The browser suite verifies separation of synthetic and disconnected modes, preset listing, and bilingual read-only command clipboard behavior. The engine suite uses fixtures only and covers input rejection, redacted summaries, denied and malformed input, and deadline status. No actual host inspection or agent integration was performed in verification. The browser build produced a separate diagnostics chunk of 11.61 kB (4.38 kB gzip); the local engine has only Node built-in imports.

## P03 component verification

The production build, all 39 Chromium tests and the four diagnostics-runner tests passed. Seven component suites exercise keyboard form controls, overlay focus and dismissal, RTL drawer and tree interaction, native dates and range validation, file restrictions, clipboard failure and sampled Axe on the form and open dialog. Vite/Rolldown emitted module-level directive warnings for Radix's upstream `use client` declarations in the static client build. Firefox, WebKit and per-component edge cases remain listed as open coverage.

## P04 data-table verification

The production build, 44 Chromium tests and four Node engine tests passed. Five table tests cover sort/filter and paging interactions, column layout persistence, virtualized row loading, denials without opt-in demo capabilities, CSV formula escaping, authorized synthetic CSV/JSON downloads and a selected-row bulk action. A live authorization service and additional combinations remain open.

## P05 chart verification

The production build and all 47 Chromium tests passed. Three chart tests exercise all eleven variants, accessible tabular values, clear unavailable/stale/partial states, simulated updates, range changes and RTL labels. The lazy chart bundle is 508.22 kB minified (141.87 kB gzip). Vite issued a chunk-size warning for that route. It remains a performance measurement and optimization item.

## P06 identity verification

The production build, 49 Chromium tests and four local diagnostics fixture tests passed. The identity tests cover mock sign-in and MFA, rejected requests, disconnected controls, denied display, session revocation confirmations, configurable role labels, explicit recovery-code reveal and absence of credential network or storage writes in the preview. Production authentication, passkey transport and policy checks are separate consumer acceptance work.

## P07 administrative template verification

The production build and 51 Chromium tests passed. The template test selected and rendered all 34 configurations, verified simulated labels and exercised billing currency, service failure, empty data, scoped example acknowledgment, and RTL labels. Product-specific business mutations are outside this verification.

## P08 update center verification

The production build and 53 Chromium tests passed. Two update tests exercised four channel choices, the mock check and installed/available versions, explicit capability/confirmation, cancellation, install and rollback history, package-verification progress, rejected channel restoration and safe Arabic presentation. Only the synthetic release adapter was invoked.

## P09 localization verification

The translation gate inspected 16 bilingual maps and 516 translation value pairs. A deliberately incomplete temporary catalog failed the check with missing-key and empty-value diagnostics. The production build and all 56 Chromium tests passed, including Arabic search across diacritics, tatweel and number variants; localized number, date and error formatting; and responsive RTL/LTR changes.

## P10 integration verification

Ten scoped ESM packages built with declarations, were packed with integrity metadata and installed into three independent example directories. React/Vite navigation and the REST fixture passed Chromium smoke tests. The Laravel/Inertia frontend built from the same local packages and a PHP 8.5/Composer 2.9 container verified the Inertia report response. The destination built from a clean frozen install without prebuilt packages. All 57 showcase Chromium tests passed and npm/Composer reported zero vulnerabilities at verification time.

The approved official-site seal decodes from a local 256×256 WebP, has alternative text in both languages, and does not cause a remote request. The four supplemental identity/clock tests passed after the change. The two exact graphical backgrounds are pending their downloadable originals.

## P11 documentation verification

All 59 Chromium tests passed during the documentation milestone. The two targeted documentation checks passed again after the live-token observer refinement. They cover preview width and direction, theme and token values, icon filtering, install instructions, copy feedback and independent integration links.

## P12 quality verification

The pinned Playwright Linux container passed 177 functional tests, 59 each in Chromium, Firefox and WebKit. Two deliberate Chromium snapshot checks were compared separately against the reviewed desktop Overview and Arabic mobile About baselines. The functional matrix excludes the two visual tests for each browser.

Five Node diagnostics tests passed, including reader limits and symbolic-link rejection using synthetic temporary inputs. Entry JavaScript was 77,948 gzip bytes (limit 97,280), and the lazy charts chunk was 140,665 gzip bytes (limit 174,080). Full manual accessibility review and background image/runtime profiling remain open.

## P13 continuous integration and candidate verification

GitHub Actions ran the frozen install, lint, scoped formatting, translation parity, TypeScript and production build, payload budgets, engine tests, license checks, dependency audits, redacted history scan, three browser engines, two visual snapshot comparisons, consumer builds and Laravel response verification. The first runs exposed container-specific Firefox HOME ownership and Git workspace trust settings. The draft isolates Firefox's test HOME and scopes Git trust to the exact checked-out workspace.

The local release candidate contained ten scoped tarballs and a 128-component CycloneDX SBOM. All thirteen entries in the SHA-256 manifest matched. [GitHub Actions run 47723603774](https://github.com/nexvary/NEXVARY-Design/actions/runs/47723603774) passed 177 functional browser tests, two visual comparisons, the Laravel protocol check and both dependency audits. It generated and uploaded ten candidate tarballs and a 128-component SBOM.

## P14 installer and release verifier

The executable was packed locally and used to generate React/Vite, React/REST and Laravel/Inertia applications. All three frontends built. Chromium checked Arabic RTL, workspace navigation, the local corporate seal and optional diagnostics in the React starters. The generated Laravel app returned the expected Inertia report in the pinned Composer/PHP container. All three existing-project integration fixtures accepted the sidecar and rolled it back without changing the host manifests.

Eight Node tests verify installer and release proposal behavior. They cover dry runs, dependency selection, unsupported versions, symlinks, failed writes, receipt-verified rollback, modified archives, incompatible release proposals and Ed25519 validation with generated keys. The test code and installer documentation identify the supported paths.

## F00 official brand

The receipt identified three owner-supplied WebP images with the requested dimensions. The original and distribution hashes are in the asset manifest. The three pinned Chromium screenshot comparisons were regenerated, inspected and passed in a separate run. The browser checks cover same-origin rendition selection and About rendering at seven widths, screen layout, day/night and system switching, contrast, persistence and sampled Axe. The app applies the system contrast preference alongside the explicit preference before shell insertion. The checks cover the explicit setting and system high contrast on a fresh document.

Three independent package consumers built with all ten tarballs. The installed React/Vite consumer rendered both same-origin product overrides. See the [visual verification](BRAND-VISUAL-VERIFICATION.md) for bytes, decode time, CPU and renderer memory observations.

## F01 implemented criteria

The acceptance fixture mounts the exported primitives in isolation. Six Chromium checks passed locally. The pinned three-engine run passed 16 checks, with two intentional skips for native clipboard permission automation on Firefox/WebKit. The checks exercise semantic tokens, forms, accessible constraints, Arabic and English calendars, overlays, feedback, appearance and product identity. Native touch picker operation and keyboard editing of the native date widget remain partial.

## F02 administrative workflows

Four Chromium tests cover the 34 template configurations and the common request lifecycle. Tests exercise empty, permission-denied, offline, invalid, partial and stale responses, plus filter recovery, cancellation and suppression of late results. The billing fixture verifies currency in both locales. The health fixture verifies the stale timestamp and removes the data after an offline response. The webhook record was returned to PARTIAL because earlier linked evidence exercised billing instead of webhook delivery.

## F03 isolated identity integration

The same-origin adapter and the browser-driven TLS identity fixture passed both targeted Chromium tests. Secure HttpOnly SameSite cookies, invalid origins, stripped response details, no browser credential persistence, server-side tenant denial, session revocation/expiry, lockout, TOTP replay prevention, recovery code single use and password reset expiry/rotation were checked with synthetic data.

## F04 defensive diagnostics

Eleven tests passed on the local Linux runner, on pinned Ubuntu 24.04 and on Debian 12 with OpenSSL 3.0.22. The isolated fixtures exercise SHA-256 public key and persistence baselines, optional process mapping indicators, mTLS authorization, cross-tenant report denial, encrypted report tampering, expiration, deletion, concurrency, client disconnection, read-size/time limits and bounded local scheduling. No production hosts or inspection targets were accessed.

## F05 installer qualification

The installer tests check profile selection, host compatibility, clock validation, authentication path validation, protected writes and explicit recovery from a synthetic interrupted journal. Recovery preserves a live process and edited generated data. React/Vite, React/REST and Laravel/Inertia remain buildable through packed local executables. Windows runs the fixture-based installer suite in its own GitHub Actions job.

## F06 isolated consumer updates

Both metrics and activity applications installed a real packaged localization dependency, migrated synthetic state, verified the upgraded package, rejected a signed but broken candidate without changing the active pointer, and rolled back. The negative unit fixture also rejects retained-package tampering before switching the active release. The generated admin UI checked a same-origin release feed with mutation controls disabled.

## F07 installed consumers

The ten scoped tarballs installed and built in independent React/Vite, React/REST and Laravel/Inertia consumers. Chromium opened the lazy charts route, rendered six product-specific fixture drawings from the installed charts distribution and checked Arabic tabular values. This closes P10.05 and retains the existing three-target consumer verification.

## F09 failure detection

The full F09 hosted workflow recorded 217 functional browser passes and three visual baseline comparisons. The intentionally mismatched isolated screenshot failed with a Playwright pixel diff. The workflow also detected strict TypeScript, lint and formatting errors from independent fixtures. GitHub successfully retained the evidence under [artifact 16029944968](https://github.com/nexvary/NEXVARY-Design/actions/runs/47752127532/artifacts/16029944968).

## F10 engineering review

A frozen dependency install, lint, strict build, notice comparison and npm audit completed locally with zero reported dependency findings. The static audit verified all 12 passive SVGs and the SHA-256 pinned bytes of the 11 distributed WebP images. The engineering candidate included ten packages, the local installer, a 128-component SBOM and verification of each SHA-256 manifest entry. The packaged installer built and exercised the three supported consumer shapes. The focused diagnostics UI fixture shows duration, stale and denied statuses, severity and scoped evidence without exposing unknown fields.

## Scoped workflows and constrained-browser profile

The administrative workflow browser suite covers role changes and audit, failed and denied settings saves, bilingual publishing and revisions, and keyboard navigation and Axe on a 375 px Arabic viewport. The REST consumer uses an installed package tarball and exercises a scoped settings write and reload against a loopback gateway.

An isolated Chromium profile ran with 4× CPU throttling, 60 ms emulated network latency, 750,000 B/s download and 250,000 B/s upload. Run the published build on loopback and use `scripts/profile-admin.mjs` with its origin. Values below are observations from one run per viewport.

| Measure | Arabic at 390 px | English at 1440 px |
| --- | ---: | ---: |
| DOM content loaded | 432 ms | 440 ms |
| Initial transferred JS | 82,496 bytes | 82,496 bytes |
| Initial transferred CSS | 6,153 bytes | 6,153 bytes |
| Day background transferred | 31,430 bytes | 105,882 bytes |
| Chart visible after navigation | 1,028 ms | 793 ms |
| Table visible after navigation | 503 ms | 451 ms |
| Rendered table rows on a virtualized 100-row page | 14 | 14 |
| Browser main-thread task time across all sampled actions | 2,961 ms | 2,320 ms |
| JavaScript heap after sampled actions | 11.1 MiB | 9.8 MiB |

The overview transferred no chart chunk. The chart route transferred 140,664 bytes of JavaScript, and table navigation transferred 49,973 bytes of JavaScript. Task time and heap are browser metrics. Physical low-memory testing, process CPU sampling for the UI and a manual screen-reader review remain open.

## Library completion review

The [criterion ledger](ACCEPTANCE-MATRIX.md) records scoped evidence for 348 of 348 engineering criteria and all 54 critical criteria. Its implementation count independently covers all 347 applicable delivery criteria. The latest checks use isolated administration and identity services, signed update consumers, generated installer targets and passive diagnostic fixtures with local and mTLS transport. Keyboard, focus and contrast have automated browser coverage. The standalone [accessibility review](ACCESSIBILITY-PERFORMANCE-REVIEW.md) records the representative exercise with Orca under P12.07. Production deployment qualification is tracked separately.

## Shared full-color icon catalog

The candidate includes 57 original gradient illustrations, 12 semantic controls and four attributed platform marks. Package verification checked 73 passive SVG assets and their local gradient references. Browser regression samples cover the entire rendered catalog, all 34 administrative templates, the twelve defensive diagnostic categories and the mobile RTL drawer. The new visual baselines use the existing pinned Playwright image. The earlier background and seal asset checks remain byte-for-byte comparisons. See the [icon guide](ICONS.md).

## Packed Full Installation

The RC.2 installer checks qualified limited Starter output. A separate RC.3 check installs the candidate using the owner scripts in a clean directory, runs dependency installation and a production build, starts the loopback-only server and drives that server through Chromium. The pinned Linux run passed all four installed-app scenarios, including comparisons against all three unchanged approved screenshots. The run captured 13 images across desktop, tablet and Arabic mobile, opened 34 distinct template routes and exercised all twelve synthetic defensive diagnostic categories. The side-by-side upgrade check preserved the original installed build. The Windows workflow uses the same distribution and tests the Windows launchers, with the visual pixel comparison reserved for pinned Linux. Production adapter and publication approval remain separate.

## RC.4 Debian distribution

The Debian matrix builds the actual candidate, creates an isolated signed distribution and runs the bootstrap on fresh Debian 12 and 13 images. The installed Full application remains running on loopback for the Chromium assertions. Additional scenarios cover missing and existing dependencies, incompatible system Node.js, failed CDN transfers, corrupt signatures and checksums, occupied targets and failed builds. CI fixture signing keys are disposable. See [the Debian installer guide](../tools/debian/README.md) for the separate release signing procedure.
