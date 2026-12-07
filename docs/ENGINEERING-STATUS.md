# Engineering status

- **P00** verified and pushed as `d8577590da9b708cba766206162ed917fa21cace`. The source can be returned to private. [Draft review](https://github.com/nexvary/NEXVARY-Design/pull/1)
- **P01** verified and pushed as `a6b7060319c3070ecae47d425031b20f2aa101dc`. It supplies the [visual identity](VISUAL-IDENTITY.md) and the Arabic/English appearance preview. Browser evidence is recorded in the [verification report](VERIFICATION-REPORT.md).
- **P02** extends the [admin shell](ADMIN-SHELL.md) with typed navigation, context controls and keyboard search. Product integrations and cross-browser acceptance are still tracked.
- **P03–P13** phase gates are tracked in the [acceptance matrix](ACCEPTANCE-MATRIX.md). The P00 app illustrates some later requirements with read-only examples. An example view is not a finished integration.

## Supplemental directive

The verified starting revision is `79ecac1426f740e66f1d7581e5b66c4b0657f962` (draft PR #3). The continuation covers company identity, background configuration and the clock independently of original application code. F00 integrates the owner-supplied day and night backgrounds and replaces the earlier official-site seal with the owner-supplied corporate seal. Optional diagnostics, security tooling, agent acceptance, P14 and central updates have their own gates in the matrix.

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

P13 adds [release engineering](RELEASE-ENGINEERING.md), a GitHub Actions verification workflow, review tarballs, a CycloneDX SBOM and SHA-256 checksums. The code milestone is [draft PR #17](https://github.com/nexvary/NEXVARY-Design/pull/17) at `96a9c27fb0359ba3dffa1f99834d374a098bcb5c`. Results are available from the [workflow runs](https://github.com/nexvary/NEXVARY-Design/actions?query=branch%3Aengineering%2Fp13-ci-release).

P14 adds the [Universal Admin Installer](INSTALLER.md), isolated integrations and a signed release verifier. The implementation is [draft PR #18](https://github.com/nexvary/NEXVARY-Design/pull/18) at `3d865d402398bba705a253f2a80b170fe349797f`. See the [workflow runs](https://github.com/nexvary/NEXVARY-Design/actions?query=branch%3Aengineering%2Fp14-installer).

**Release decision: NO-GO for stable.** Complete production service integrations, expanded diagnostics with authorized agents, central distribution and consumer migrations, manual accessibility and remaining acceptance cases before reconsidering stable.

F00 closes the six official-background criteria and re-verifies the corporate seal. The original archive, optimized assets and lab measurements are documented with the [brand manifest](BRAND-ASSET-MANIFEST.md), [visual evidence](BRAND-VISUAL-VERIFICATION.md) and [draft PR #19](https://github.com/nexvary/NEXVARY-Design/pull/19).

F01 reviewed the 39 remaining IMPLEMENTED entries after F00. It verified 37 and retained two partial native-control criteria in the [acceptance matrix](ACCEPTANCE-MATRIX.md).

F02 verifies common administrative template request behavior and strengthens billing and system health evidence. Product-specific mutation and backend scenarios remain open.

F03 verifies the same-origin identity service contract and several isolated HTTPS workflows. Product WebAuthn, device and enrollment journeys remain open.

F04 adds optional defensive baseline comparisons and process-map indications, a mutually authenticated agent, encrypted report history and bounded local scheduling. Isolation tests passed on Debian and Ubuntu. Full host runtime, semantic SSH and network posture, and independently authorized production validation remain open.

F05 adds selectable installer profiles, clock and authentication configuration and journaled recovery. Live update integration and in-place modification of existing host files remain separate from sidecar generation.

F06 verifies signed central update proposals and exercises the install, migrate, verify and rollback cycle in two isolated consumers. The installed Update Center can show application-owned release availability; production signing and rollout remain owner-controlled.

F07 renders the installed ChartCard and its shipped styles in six product-shaped fixtures. All fifteen P10 package and integration criteria now have documented verification.

F08 adds a focusable scroll region for overflowing tables and records a constrained runtime review. Manual assistive technology and physical device qualification remain open.

F09 verifies intentional visual and static regressions on GitHub and retains the evidence artifact. F10 verifies static asset integrity, an isolated connected diagnostic display, and release-candidate artifacts for engineering review. F11 and F12 retain the NO-GO decision. See the [qualification report](FINAL-QUALIFICATION-REPORT.md).

## Library completion from 4aec19c

All 54 critical criteria have scoped verification, including the twelve executable defensive diagnostic categories in P06A.02. Implementation covers 347 of 347 applicable criteria. Engineering verification covers 347 of 348 criteria and leaves the manual accessibility assessment open. Installed consumer applications verify the public library independently of production deployment. See the [remaining qualification gaps](REMAINING-GAPS.md) and [release decision](RELEASE-READINESS-MATRIX.md).
