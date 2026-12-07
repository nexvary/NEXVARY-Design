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

F09 uploaded an [intentional regression evidence artifact](https://github.com/nexvary/NEXVARY-Design/actions/runs/47752127532/artifacts/16029944968). The signed package update and installer checks qualify the isolated consumers. The release inventory includes the local installer, the ten libraries, notices, SHA-256 and SBOM. Stable eligibility remains gated by the seven open critical criteria and the outstanding product and manual accessibility evidence. The existing 0.0.0 artifact is an engineering review build.


## Library completion review

The scoped administration tests now qualify three critical templates against an isolated service. Library engineering verification stands at **250 of 348**, including **47 of 54 critical**. The seven open critical IDs are `P06A.01`, `P06A.02`, `P06A.04`, `P06A.05`, `P06A.06`, `P06A.09`, and `P06A.11`. The matrix distinguishes these scopes from production qualification. The network baseline and isolated YARA measurement provide partial evidence for two of these rows. Outstanding library-critical criteria keep both the release-candidate and stable gates at **NO-GO**.
