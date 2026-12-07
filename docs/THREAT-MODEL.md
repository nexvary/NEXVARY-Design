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

## Optional diagnostics and installer

- A web request may select only a registered operation ID and validated parameters. The local engine must reject shell text, arbitrary targets, unsupported operations and an unverified scope.
- A connected server or agent must enforce least privilege, tenant scope, authorization and cancellation/timeout policy. No network probe runs against an unspecified or unauthorized destination.
- Evidence can contain sensitive paths, process data and timestamps. Collect redacted summaries locally and separate scoped evidence access, transport encryption, retention and deletion from the UI layer.
- Indicators are evidence to review. Unavailable, canceled and permission-denied operations have different statuses from verified checks. The engine must never claim absence of compromise.
- The installer accepts a scoped destination and rejects unexpected file overwrites and path escapes. No package update may deploy itself to a consuming production environment.

The F03 identity adapter fixes the browser request origin and maps service responses to known safe states. Identity, tenant, action authorization, rate limits, token issuance, CSRF validation and session expiry are enforced by the connected backend. Fixture coverage does not qualify product identity deployments or WebAuthn ceremonies.
