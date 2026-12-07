# Remaining qualification gaps

- Admin templates still need domain-owned backends and tested business workflows wherever the showcase uses fixtures.
- Production authentication, MFA and WebAuthn depend on compatible host services and real server-side policy verification. Use synthetic account data for isolated tests.
- Defensive diagnostics remain optional. Scope enforcement, bounded read-only evidence and an approved service boundary are prerequisites for connected inspection.
- Central update proposal verification needs complete upgrade and recovery evidence across consumers. Deployments require consumer authorization.
- Complete the installer template and recovery cases still open in the matrix. Preserve sidecar defaults.
- Exercise manual accessibility with assistive technology and collect constrained-device measurements beyond the recorded lab profiles.
- Complete the [acceptance matrix](ACCEPTANCE-MATRIX.md). Keep release candidate and stable decisions tied to the [readiness gates](RELEASE-READINESS-MATRIX.md).
