# Identity and access UI

The optional source entry point is `packages/auth-ui/index.ts`. `AuthFlowCard` presents sign-in, sign-out, password recovery/reset/change, verification, MFA setup/challenge, passkey, recovery, denied and locked states. `AccountSecurity` renders server-supplied records about sessions, devices, registered passkeys, notifications and audit events. `RecoveryCodes` displays operator-supplied codes only on explicit reveal.

An `AuthAdapter` accepts a typed operation and an abort signal and returns a bounded outcome. A demonstration adapter is selected explicitly in the showcase. The shared form enables a service adapter only in normal mode and a demonstration adapter only in a preview. Demo fields have fixed synthetic values. The credential form uses transient browser fields and clears input after requests. Components keep credentials and recovery codes out of browser persistence.

## Product integration

- The consuming product authorizes every operation and owns tenant scope, sessions, CSRF validation, rate limits, service-specific verification, revocation and secure cookie configuration.
- Passkey ceremonies and MFA enrollment rely on the product service. Supply the ceremony handler through the adapter and enrollment information through its explicit content slot.
- Configure role IDs and capabilities through host data. The supplied names are examples, and displayed access state is part of presentation.
- Denials and faults use bounded messages without showing raw service errors. For recovery workflows, hosts should return a neutral outcome that preserves account privacy.
- Use the preview to test operation and permission affordances with fictional data. Product-specific integration must verify account and organization scoping before enabling live actions.

## Same-origin HTTP adapter

`createSameOriginAuthAdapter` accepts an application-owned root-relative HTTPS endpoint and a callback that returns the current anti-CSRF token. The adapter submits a typed action with same-origin credentials, rejects redirects, requests fresh responses and returns a fixed result enum. The host decides account identity, tenant membership, action eligibility, rate limits and the lifetime of all cookies and tokens. Keep secrets in memory during the request or in host-issued Secure HttpOnly cookies as appropriate.

The Playwright identity fixture uses a loopback HTTPS server, an ephemeral local test certificate and synthetic identities. It tests login, logout, TOTP replay denial, one-time recovery codes, password reset expiry and reuse, session expiry and revocation, lockout, cross-tenant denial and audit redaction. It is a verification fixture. A product needs its own managed identity service, audited WebAuthn ceremonies, enrollment, policy and delivery infrastructure.

Password-change forms accept an optional `passwordMinimum`. They reject a too-short or unchanged new password before invoking the service. The server must still enforce its account policy. Email verification adapters can return `pending-verification` and `verified` when the service reports those states.

A passkey consumer can pass a `PasskeyCeremony` with an abort-aware `authenticate` callback. It owns the browser and backend ceremony. The UI handles pending, cancellation and response presentation, and discards a reply received after cancellation. Account security records may carry device trust, notification read state and authorized audit event metadata. Enrollment uses independent registered, unverified and unavailable states. Notification read callbacks receive only the authorized record ID and an abort signal.
