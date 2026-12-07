# NEXVARY-Design qualification

The engineering series applies the official assets, closes previously implemented criteria, adds typed administrative lifecycle states and qualifies isolated identity, inspection, package installation and update paths. It remains under draft review.

## Release decision

**NO-GO for v1.0.0-rc.1 and the stable release.** The review artifacts intentionally retain the existing engineering version. The candidate directory includes ten library tarballs, the installer, version and source commit metadata, release notes, distribution hashes and a CycloneDX SBOM.

The verified browser engines, package consumers, role scopes and release review cases are recorded in the [verification report](VERIFICATION-REPORT.md). Use the [acceptance matrix](ACCEPTANCE-MATRIX.md) for the exact count and [readiness gates](RELEASE-READINESS-MATRIX.md) for release decisions. Critical criteria still require product-owned service and domain qualification. Manual screen-reader and physical low-memory coverage remains open. Production certificates, signing keys, identity services and integrated product environments require owner-managed configuration and qualification.

## Verified engineering progression

| Milestone | Review |
| --- | --- |
| F00 supplied brand artwork | [Draft #19](https://github.com/nexvary/NEXVARY-Design/pull/19) |
| F01 component verification | [Draft #20](https://github.com/nexvary/NEXVARY-Design/pull/20) |
| F02 administrative workflows | [Draft #21](https://github.com/nexvary/NEXVARY-Design/pull/21) |
| F03 identity fixture | [Draft #22](https://github.com/nexvary/NEXVARY-Design/pull/22) |
| F04 defensive diagnostics | [Draft #23](https://github.com/nexvary/NEXVARY-Design/pull/23) |
| F05 installer | [Draft #24](https://github.com/nexvary/NEXVARY-Design/pull/24) |
| F06 signed update cycle | [Draft #25](https://github.com/nexvary/NEXVARY-Design/pull/25) |
| F07 installed product-shaped consumers | [Draft #26](https://github.com/nexvary/NEXVARY-Design/pull/26) |
| F08 keyboard and runtime review | [Draft #27](https://github.com/nexvary/NEXVARY-Design/pull/27) |
| F09 failure artifacts | [Draft #28](https://github.com/nexvary/NEXVARY-Design/pull/28) |

See the [security review](FINAL-SECURITY-REVIEW.md) for the controls exercised and residual boundaries.

The review verifies **247 of 348 criteria (71.0%)**, up from **180 of 348 (51.7%)**. Forty-four of 54 critical criteria are verified. Ten critical items remain in progress, tracked with the other open requirements in the acceptance matrix.
