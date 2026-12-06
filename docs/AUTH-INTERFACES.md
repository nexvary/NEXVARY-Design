# Identity and access UI

The optional source entry point is `packages/auth-ui/index.ts`. `AuthFlowCard` presents sign-in, sign-out, password recovery/reset/change, verification, MFA setup/challenge, passkey, recovery, denied and locked states. `AccountSecurity` renders server-supplied records about sessions, devices, registered passkeys, notifications and audit events. `RecoveryCodes` displays operator-supplied codes only on explicit reveal.

An `AuthAdapter` accepts a typed operation and an abort signal and returns a bounded outcome. A demonstration adapter is selected explicitly in the showcase. The shared form enables a service adapter only in normal mode and a demonstration adapter only in a preview. Demo fields have fixed synthetic values. The credential form uses transient browser fields and clears input after requests. Components keep credentials and recovery codes out of browser persistence.

## Product integration

- The consuming product authorizes every operation and owns tenant scope, sessions, CSRF validation, rate limits, service-specific verification, revocation and secure cookie configuration.
- Passkey ceremonies and MFA enrollment rely on the product service. Supply the ceremony handler through the adapter and enrollment information through its explicit content slot.
- Configure role IDs and capabilities through host data. The supplied names are examples, and displayed access state is part of presentation.
- Denials and faults use bounded messages without showing raw service errors. For recovery workflows, hosts should return a neutral outcome that preserves account privacy.
- Use the preview to test operation and permission affordances with fictional data. Product-specific integration must verify account and organization scoping before enabling live actions.
