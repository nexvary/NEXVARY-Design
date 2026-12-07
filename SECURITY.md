# Security

Report suspected security issues through a private channel to the repository owner. Avoid placing credentials, live logs or customer records in public issues and pull requests.

See [the threat model](docs/THREAT-MODEL.md) for the reference application's trust boundaries. A consuming product owns authentication, authorization, data isolation and operational actions.

Optional diagnostics must be local-first, explicitly authorized and treated as an independent security boundary. No endpoint may accept arbitrary shell text or share live results with external services by default. See the [supplemental threat model](docs/THREAT-MODEL.md#optional-diagnostics-and-installer).

The optional F04 diagnostic agent binds each operation and report to an authenticated client certificate. Deployments must supply the private CA, scoped identity policy, tenant definitions and an externally provisioned encryption key. The default showcase runs without a connected agent. See [Security diagnostics](docs/SECURITY-DIAGNOSTICS.md) for validated scopes and limits.

The [final engineering security review](docs/FINAL-SECURITY-REVIEW.md) records exercised boundaries, audit evidence and the remaining production checks.
