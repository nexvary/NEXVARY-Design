# NEXVARY Design engineering instructions

## Scope

Build a reusable, bilingual administrative design system for NEXVARY products. Product business logic, production authorization and customer data belong to each consuming backend. Work in `nexvary/NEXVARY-Design`. `nexvary/NEXVARY-Web-Platform` was the read-only P00 reference. P00 is independently reproducible from the destination. Consult `satnaing/shadcn-admin` and `shadcn-ui/ui` when evaluating UI components and respect upstream licenses.

## Execution and architecture

- Follow the ordered phases in [the implementation plan](docs/IMPLEMENTATION-PLAN.md) and use typed, framework-neutral React components. Keep all dependencies from a component to a host application explicit.
- Complete and verify each milestone independently. Use the pinned destination lockfile. Keep a component's state, edge cases and observable behavior testable from its public entry point.
- Keep application fixture data separate from library packages. Use bilingual synthetic examples and never describe simulated values as live service measurements.
- Place product integration demonstrations and documentation in the destination. Obtain separate approval before merging or modifying another product.

## Security and licenses

- Only retain public third-party assets with verified rights, original notices and an auditable source revision.
- Exclude credentials, production data, private backends, infrastructure metadata and proprietary code from public commits. Keep auth, permissions, tenant isolation and privileged actions in the product backend. Do not persist auth material in browser storage.
- Keep package notices in the shipped artifact. Audit dependencies and scan each candidate before pushing. Document limitations in [the threat model](docs/THREAT-MODEL.md).

## Localization and verification

- Support Arabic and English, logical CSS, bidirectional isolation and localized numbers and dates. Exercise LTR and RTL for responsive navigation, charts, forms, tables and overlays.
- Test milestone behavior, type check, build, and capture evidence. Add cross-browser, visual, accessibility, security and consumer checks as their phases require. Automated Axe screening is only one part of WCAG review.
- Update [the acceptance matrix](docs/ACCEPTANCE-MATRIX.md) and [verification report](docs/VERIFICATION-REPORT.md) alongside implementation. Mark VERIFIED only with observed evidence tied to an immutable commit and test or reproducible check. Do not count PARTIAL, BLOCKED or DEFERRED as verified.

## Git and releases

- Resume by reading the matrix, status and latest destination commit. Fetch the destination, compare the local branch and upstream, preserve user edits and verify the starting SHA.
- Use a milestone branch and draft PR. Push normally, verify the remote SHA, and report changes, tests, acceptance and CI. Never force push, merge a PR without owner approval, or change repository privacy.
- Use Semantic Versioning and ship notices, SBOM and hashes as release automation becomes available. Publish packages publicly only after owner approval, and label pre-release artifacts accordingly.

## Supplemental identity, diagnostics, and installation scope

- P00 is closed. Start from a verified destination revision. The original reference may remain private. Keep all existing reviews draft until approved.
- Derive About the Developer and platform links from one bilingual configuration with approved destinations. Use only artwork explicitly approved for redistribution. Verify artwork against the pinned receipt and [asset manifest](docs/BRAND-ASSET-MANIFEST.md). Keep full-resolution reference originals in owner-controlled storage.
- Default templates include About, a separately rendered clock and support for an approved local background. Keep accessibility preferences, offline operation, and safe local persistence.
- Keep optional diagnostics, local engine and trusted agent outside the core UI dependency graph. Accept typed operation IDs only, no arbitrary command input. Diagnostics inspect explicitly authorized environments; enforce authorization, tenant isolation and bounded, read-only behavior on the backend. Default to no remote telemetry, no memory capture and no collection of secrets.
- The P14 installer uses a dry run, validates compatibility and preserves existing files. Back up changes and make recovery reproducible. Central updates must honor version and artifact integrity, with a reviewed rollback.

## Library completion and release policy

- Continue the latest approved F11–F24 sequence using the `nexvary` GitHub identity. Preserve the existing drafts and original acceptance IDs. Open one linked draft for a cohesive continuation.
- Assess software implementation, functional integration, engineering verification, library release readiness, consumer qualification and production deployment independently. Keep consumer deployment evidence out of library implementation totals.
- Use local fixtures, isolated applications, containers and temporary credentials to verify library-owned behaviors. Continue independent implementation when external services or production credentials are unavailable.
- Use targeted checks while developing and complete the required matrix at integration and release gates. Keep VERIFIED tied to observed evidence. Never infer release approval from a percentage or publish an official release without owner approval.
