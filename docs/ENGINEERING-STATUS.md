# Engineering status

- **P00** verified and pushed as `d8577590da9b708cba766206162ed917fa21cace`. The source can be returned to private. [Draft review](https://github.com/nexvary/NEXVARY-Design/pull/1)
- **P01** verified and pushed as `a6b7060319c3070ecae47d425031b20f2aa101dc`. It supplies the [visual identity](VISUAL-IDENTITY.md) and the Arabic/English appearance preview. Browser evidence is recorded in the [verification report](VERIFICATION-REPORT.md).
- **P02** extends the [admin shell](ADMIN-SHELL.md) with typed navigation, context controls and keyboard search. Product integrations and cross-browser acceptance are still tracked.
- **P03–P13** phase gates are tracked in the [acceptance matrix](ACCEPTANCE-MATRIX.md). The P00 app illustrates some later requirements with read-only examples. An example view is not a finished integration.

## Supplemental directive

The verified starting revision is `79ecac1426f740e66f1d7581e5b66c4b0657f962` (draft PR #3). The continuation covers company identity, background configuration and the clock independently of original application code. The approved official-site seal is now embedded. The two background files remain BLOCKED pending downloadable originals. Optional diagnostics, security tooling, agent acceptance, P14 and central updates have their own gates in the matrix.

The supplemental diagnostics draft adds the optional browser module and an initial four-check Linux runner. The local engine is fixture-verified. Connected agents, production authorization, report lifecycle, and other inspection categories remain tracked.

P03 adds a [shared component preview](COMPONENTS.md) using native form controls, Radix and React DayPicker. See the acceptance matrix for checked interactions and open coverage.

P04 adds a [data table reference](DATA-TABLES.md), local and mock server filtering/pagination and adapter contracts for authorized export and bulk actions.

P05 adds a [chart and metric preview](CHARTS.md) with explicit provenance labels and equivalent table data. The stream is synthetic. Live service calibration and additional chart edge cases remain open.

P06 adds optional [identity and access UI contracts](AUTH-INTERFACES.md) backed by synthetic adapter tests. Product-side enrollment, WebAuthn ceremonies, antiforgery and authorization require independent integration verification.

P07 registers [34 administrative templates](ADMIN-TEMPLATES.md) with synthetic scenarios. Product mutations and criterion-specific business journey tests remain open.

P08 adds a [unified update center](UPDATE-CENTER.md) with local mock progress and confirmation paths. Central package verification, compatibility enforcement and live product rollout remain release-service and packaging work.

P09 adds [shared localization helpers and a translation gate](LOCALIZATION.md). The local check complements the browser direction and language tests.

P10 builds ten local packages and includes independent React/Vite, REST and Laravel/Inertia sample applications. Product guides are linked from the [integration guide](INTEGRATION-GUIDE.md).

P11 adds [interactive documentation](SHOWCASE.md) in the showcase, covering the component examples, design tokens, icon filters and integration guidance.

P12 uses three browser engines, screenshot baselines and payload budgets. See [quality checks](QUALITY.md) and the verification report for exact coverage and outstanding accessibility work.
