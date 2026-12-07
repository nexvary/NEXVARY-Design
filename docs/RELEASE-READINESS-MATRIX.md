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
