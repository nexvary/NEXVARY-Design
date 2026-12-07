# Remaining qualification gaps

## Library engineering

- **Implementation** has 347 of 347 applicable criteria delivered within the library and its delivery tooling. The [acceptance matrix](ACCEPTANCE-MATRIX.md) records the scope and evidence by criterion.
- **Engineering verification** has 347 of 348 criteria verified, including all 54 critical criteria. P12.07 requires a recorded manual accessibility assessment with keyboard, focus, contrast and representative screen-reader behavior. Browser and Axe coverage is recorded in the [accessibility review](ACCESSIBILITY-PERFORMANCE-REVIEW.md).
- **Release readiness** remains NO-GO for `v1.0.0-rc.1` while that library assessment is open. The [readiness matrix](RELEASE-READINESS-MATRIX.md) records the decision and publication gate.

## Production and external qualification

- Products adopting the administrative templates and identity flows own their production data, authorization, enrollment and service configuration.
- Adopting products qualify their update authorization, signing, distribution and recovery. Two isolated consumers exercise signed update and rollback flows for library acceptance.
- Connected defensive diagnostics require an independently authorized deployment and a service-owned scope. Library evidence is available from isolated passive checks and mTLS fixtures.
- Physical device and deployment-specific performance measurements are external qualification. The [accessibility and performance review](ACCESSIBILITY-PERFORMANCE-REVIEW.md) records constrained laboratory samples.
