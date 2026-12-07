# Arabic and English localization

`packages/i18n` exposes supported locales, direction, bilingual values, search normalization, formatters and validation messages. Use the host locale for date/number output and supply the relevant timezone for date-based business values. UI sets the document language and direction and preserves the selected locale in this browser.

Use logical CSS for directional layouts and isolate mixed-direction identifiers with `bdi`. The calendar chooses language and direction, drawers follow the inline start/end edge, and tables provide localized controls. Numeric charts preserve their chosen time-axis orientation and provide equivalent table values in the interface direction.

Run `npm run check:translations` to compare explicit `en/ar` object maps and paired literals in application and package source. It detects missing keys and empty literal values. Host-supplied content and context-dependent wording require product review.
