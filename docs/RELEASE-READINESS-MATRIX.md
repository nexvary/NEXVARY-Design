# Release readiness

| Gate | Evidence | Decision |
| --- | --- | --- |
| Official brand | [Approved asset manifest](BRAND-ASSET-MANIFEST.md) and [visual verification](BRAND-VISUAL-VERIFICATION.md) | Verified in library scope |
| Library implementation | [Acceptance matrix](ACCEPTANCE-MATRIX.md) | 347 of 347 applicable criteria |
| Critical engineering verification | [Acceptance matrix](ACCEPTANCE-MATRIX.md), including all twelve authorized defensive categories | 54 of 54 verified |
| Signed package and consumer workflows | SHA-256, CycloneDX SBOM, signed update exercises and generated consumer applications | Engineering review build |
| Full library engineering verification | [Verification report](VERIFICATION-REPORT.md) and [accessibility review](ACCESSIBILITY-PERFORMANCE-REVIEW.md) | RC.2 demonstrated the 348 library criteria. RC.3 requalifies the two affected installer rows and includes the previous manual accessibility assessment. |
| Production adapter qualification | Application-specific identities, data, authorization and deployment workflows | Tracked separately from library acceptance |
| v1.0.0-rc.3 | Packed Full Installation gates at the candidate SHA and owner review of the installed application | Engineering review only |
| Official publication | Release gates and owner approval | Pending |

The library evidence uses independent consumer applications. It covers all 34 administrative templates, table selection and print, chart geometry and freshness, service-backed identity and release workflows, and managed installer replacement and restoration. The production adapter review applies separately when an application adopts the library.

The `v1.0.0-rc.3` distribution provides the installer, ten libraries, Windows and Linux launchers, notices, SHA-256 and the SBOM. The [intentional regression evidence](https://github.com/nexvary/NEXVARY-Design/actions/runs/47752127532/artifacts/16029944968) demonstrates the existing regression gates.
