# Release readiness

| Gate | Evidence | Decision |
| --- | --- | --- |
| Official brand | [Asset manifest](BRAND-ASSET-MANIFEST.md) and [visual verification](BRAND-VISUAL-VERIFICATION.md) | Engineering review |
| Package and build integrity | Candidate manifest, SHA-256, CycloneDX SBOM and checked GitHub workflow | Available for engineering review |
| Production adapter qualification | Application-specific authorization, identities, data and service workflows | Open |
| Diagnostic qualification | Optional isolated defensive tests and documented limits | Open |
| Central update qualification | Signed proposal verification and consumer lifecycle checks | Open |
| Full accessibility, performance and consumer testing | [Acceptance matrix](ACCEPTANCE-MATRIX.md) and [verification report](VERIFICATION-REPORT.md) | Open |
| v1.0.0-rc.1 and stable publication | Applicable gates and owner approval | NO-GO |

The readiness decision is independent of the percentage of verified criteria. Open mandatory or critical criteria prevent a stable recommendation.

F09 uploaded an [intentional regression evidence artifact](https://github.com/nexvary/NEXVARY-Design/actions/runs/47752127532/artifacts/16029944968). The signed package update and installer checks qualify the isolated consumers. The release inventory includes the local installer, the ten libraries, notices, SHA-256 and SBOM. The candidate is an engineering review build. Release remains gated by library acceptance and documented external qualification.

## Library completion review

The scoped administration tests qualify roles, system settings and content against an isolated service. The open-source and defensive diagnostics work added local and agent transport, runtime review and network posture with an authorized offline firewall and TLS fixture. Release notes and dated update history passed a dedicated browser service fixture. Library engineering verification stands at **309 of 348**, including **54 of 54 critical**.

All critical criteria now have scoped engineering evidence. P06A.02 covers twelve executable defensive categories with isolated local, mTLS and bilingual browser evidence. Remaining library acceptance and demonstrated release gates still apply, and deployment qualification is tracked independently. The release-candidate and stable gates remain **NO-GO** for this milestone.

Domain behavior is now exercised for all 34 administrative templates. The packed REST consumer uses the public template adapter.

Chart and data-table library criteria are covered by chart geometry, timed freshness, adapter, virtualization and print fixtures.
