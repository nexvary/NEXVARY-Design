# NEXVARY Design

Shared administrative interface and design system for NEXVARY products.

The P00 owner-console reference includes an English and Arabic showcase, reusable shell and UI primitives, and 20 views covering the operating, identity, publishing, and platform surfaces. All records and authentication previews are synthetic.

## Run the reference

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

```sh
npm run build
npx playwright install chromium
npm run test:browser
```

Set `NX_CHROMIUM_PATH` to use an existing Chromium executable for the browser tests. The production build is in `dist/` and can be served by a static server. Use `npm run preview` to verify the built app.

- [Source extraction manifest](docs/SOURCE-EXTRACTION-MANIFEST.md)
- [Admin shell](docs/ADMIN-SHELL.md)
- [Engineering acceptance matrix](docs/ACCEPTANCE-MATRIX.md)
- [Dependency inventory](docs/DEPENDENCY-INVENTORY.md)
- [License compliance](docs/LICENSE-COMPLIANCE.md)
- [P00 acceptance](docs/P00-ACCEPTANCE.md)

Authentication, deployment, and other operational actions belong to the consuming product's backend. The showcase previews these surfaces locally.

Default showcase navigation includes **About the Developer**, and the common topbar includes `NxDigitalClock`. Console Controls contains clock, time zone, theme and background-preference settings. A host can supply an approved local graphic for each effective theme and an optional trusted server-clock sample.

[Optional security diagnostics](docs/SECURITY-DIAGNOSTICS.md) documents the separate local runner, fixture verification and connected-mode requirements. The showcase presents its demo and manual registry without connecting to a live host.

The [official artwork](docs/BRAND-ASSET-MANIFEST.md) includes responsive day and night backgrounds and the corporate seal. The [visual verification](docs/BRAND-VISUAL-VERIFICATION.md) links screenshots and reports load and memory measurements.

See the [qualification report](docs/FINAL-QUALIFICATION-REPORT.md) and [release readiness matrix](docs/RELEASE-READINESS-MATRIX.md) for current verification and open production gates.
