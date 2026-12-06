# Threat model

The P00/P01 reference loads static licensed assets and synthetic records. The only browser persistence is the chosen locale and visual preferences. The public repository and build artifacts are separate trust boundaries from any live NEXVARY product.

| Risk | Current treatment | Future integration evidence |
| --- | --- | --- |
| Source secret or production data leakage | Only reviewed assets and notices copied. Git secret scan and output checks run. | Continue manifest review, lock scans and artifact checks. |
| Active asset or content injection | Passive SVG allowlist. JSX escapes sample record strings. No remote asset dependency. | Audit rich text, URLs, uploads and third-party embeds before adding them. |
| Credential collection | Authentication preview values are read-only and synthetic. Browser tests observe storage and outgoing requests. | Verify cookie/session design, CSRF and logout in each integration. |
| Unauthorized operations, including IDOR and tenant crossing | No privileged backend calls in the reference. | Each adapter requires product-side authorization and tenant checks. |
| False operational readings | Display uses simulated data labels. | Require source and freshness metadata for live service readings. |
| Supply chain compromise | Pinned lockfile, preserved package notices, and dependency audit. | Automated integrity checks, SBOM and signed release policies in release phase. |
