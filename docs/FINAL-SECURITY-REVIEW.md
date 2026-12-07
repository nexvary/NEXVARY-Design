# Final engineering security review

The review boundary is the NEXVARY-Design repository, its generated packages and the isolated fixtures. No production targets or other product repositories were used.

| Area | Verified evidence | Remaining production evidence |
| --- | --- | --- |
| XSS and unsafe SVG | Static allowlist checks the 12 retained SVGs for known elements and attributes. CMS and fixture text, status responses and JSON are rendered as inert React text. The CMS browser fixture verifies that literal markup does not create an element. | Audit each product's rich text, file upload handlers, URLs and external embeds. |
| Browser credentials and CSRF | The same-origin identity fixture verifies strict secure cookies, token handling, origin rejection, expiry and logout. | Qualify product identity storage, renewal, auth policy, WebAuthn and recovery delivery. |
| IDOR and tenancy | The HTTPS identity service, workflow HTTP fixture and scoped HTTPS-to-mTLS diagnostics service deny cross-tenant operations in isolated fixtures. Workflow writes recheck permissions and versions on the server. | Verify every product's resource scopes and connected application roles. |
| Local diagnostics and input | Fixed IDs, known paths, deadlines, transport cancellation, aggregate evidence and read-only operation are tested. Approved offline SSH, runtime, nftables and certificate inputs are bounded and produce aggregate output. | Qualify real approved hosts, deployment keys, operational retention and wider baselines. |
| Paths, rollback and writes | Installer journals backstopped by hashes, protected writes, trusted directory and symlink refusal. Linux and Windows jobs exercise real platform paths. | Confirm host-specific deployment policies and interrupted recovery in managed installations. |
| Export safety | CSV tests exercise resolved numeric values, delimiters and text formula neutralization. | Confirm export authorization and policy at each product API. |
| Supply chain | Frozen dependency install, package notices, SHA-256, CycloneDX, Ed25519 update checks, Gitleaks and npm/Composer audits. | Verify the production signer and distribution permissions and renew audits for release approval. |
| Brand files | WebP distribution bytes are compared to the reviewed manifest and 12 passive SVGs are allowlisted. | Keep provenance and checksums when adding approved artwork. |

The latest engineering candidate stays on the private-to-package build path. Artifact verification prevents adopting modified bytes under the exercised trust policies. It does not replace the product owner's release and deployment process.
