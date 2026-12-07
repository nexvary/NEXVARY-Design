# Remaining qualification gaps

## Library engineering

- **Implementation** has 347 of 347 applicable criteria delivered within the library and its delivery tooling. The [acceptance matrix](ACCEPTANCE-MATRIX.md) records the scope and evidence by criterion.
- **Engineering verification** has 348 of 348 criteria verified, including all 54 critical criteria. The [accessibility review](ACCESSIBILITY-PERFORMANCE-REVIEW.md) records the representative manual and automated coverage.
- **Release readiness** uses the `v1.0.0-rc.2` workflow artifact for draft review. The [readiness matrix](RELEASE-READINESS-MATRIX.md) records the gates for review and official publication.

## Production and external qualification

- Products adopting the administrative templates and identity flows own their production data, authorization, enrollment and service configuration.
- Adopting products qualify their update authorization, signing, distribution and recovery. Two isolated consumers exercise signed update and rollback flows for library acceptance.
- Connected defensive diagnostics require an independently authorized deployment and a service-owned scope. Library evidence is available from isolated passive checks and mTLS fixtures.
- Physical device and deployment-specific performance measurements are external qualification. The [accessibility and performance review](ACCESSIBILITY-PERFORMANCE-REVIEW.md) records constrained laboratory samples.
