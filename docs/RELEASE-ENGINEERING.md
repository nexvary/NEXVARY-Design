# Release engineering

All packages share a Semantic Versioning version. A candidate is identified by its version and full commit SHA. Record changes in the Unreleased section of the changelog. Use a major increment for incompatible public changes, a minor increment for compatible additions, and a patch increment for compatible corrections once the stable line exists.

Run the verification workflow for a draft. Build local review artifacts with:

```sh
npm ci --ignore-scripts
npm run build:packages
npm run build:candidate -- /path/to/new-candidate-directory
cd /path/to/new-candidate-directory
sha256sum -c SHA256SUMS
```

The directory contains the compiled tarballs, a commit-specific manifest, a CycloneDX SBOM and release notes. Use checksums from a trusted distribution source. The generated checksum manifest detects content changes and does not attest who produced the artifacts.

The GitHub workflow uses read-only repository permissions. Its candidate upload is a workflow artifact on the destination repository. A production release and consumer upgrade each require an explicit decision from their respective owners.

## Central update verification

`tools/release-verification.mjs` checks a candidate proposal with an out-of-band trusted Ed25519 public key. The signed JSON carries the version, channel, full commit and `packages` entries with archive name and SHA-256. Pass the downloaded archive bytes, an explicitly selected channel and the consumer's compatible major version. The verifier returns a proposal that the owner can review and contains no installation or publishing operation.

For migration, retain the previous trusted tarballs and consumer lockfiles. Verify the proposed release for each consumer, review the candidate's release notes and migration requirements, and use a separate checkout to rebuild and test before adopting it. To revert, restore the consumer's last known working manifests and lockfile, reinstall from the retained artifacts and rerun its checks. The verification tests use generated keys and synthetic bundles. Integrating the signer, storage and deployment adapters requires the consumer owners' configuration.

## Versioned consumer update store

`tools/consumer-update.mjs` checks channel compatibility, signatures, archive hashes and version precedence before making a proposal eligible. An apply operation requires explicit approval and an application-owned verification callback. It stages the candidate and writes a new active pointer only after verification. The existing slot stays available for rollback. Failed candidates do not replace the active pointer. Rollback re-verifies the retained signed package and runs the same application check before restoring it. Use a dedicated private directory. Abrupt process termination can leave an inactive candidate or lock for operator review.

`npm run verify:updates` independently verifies metrics and activity consumers. Each installs a packaged localization release, upgrades and migrates synthetic state, rejects a signed but failing application build, and returns to the retained version and its previous state. These are isolated consumers. Production release distribution, signing-key provisioning, migrations and owner approvals remain product responsibilities.

The engineering candidate now includes the private installer as a separately identified archive in `candidate.json`. Its generated templates and brand notice are checked before packing, and `SHA256SUMS` covers the installer alongside the ten libraries and release metadata.
