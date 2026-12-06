# P00 owner-console extraction

Source: `nexvary/NEXVARY-Web-Platform@7cbe9b74811c9ba2a20436124b768db050dd4f13` (`main`). Destination: `nexvary/NEXVARY-Design`, branch `engineering/p00-owner-ui-extraction`.

| Gate | Evidence |
| --- | --- |
| Source pinned and destination checked | Source default ref matched the inspected shallow checkout. The destination was public and empty. The authorized account reported push permission. |
| Complete tree classified | [Source extraction manifest](SOURCE-EXTRACTION-MANIFEST.md) contains all 393 tracked paths. |
| Allowlisted assets and original notices retained | 12 icons, two font files and two notices. The inventory distinguishes direct reuse, independent implementations, references and blocked/excluded material. |
| Standalone ownership reference | Twenty navigable React views, application-independent shell/links, shared card/status/metric components, generic icons, source-inspired palette, RTL/LTR, mobile drawer and synthetic data only. |
| Operational isolation | No production routes, client-side token storage, write endpoints, original app package or live services. Authentication preview fields are read-only. |
| Reproducible build and verification | See [verification report](VERIFICATION-REPORT.md). |
| Remote publication and Git history | GitHub draft review records the pushed branch and commit. The default branch contains the initialization commit only. |

P00 preserves the public presentation baseline and records exclusions. The baseline contains preview flows for sign-in, passkeys and MFA and read-only examples of deployments, updates and recovery. Product-specific behavior, risk algorithms and privileged server actions were excluded. The reimplemented interface is a standalone design reference with representative views.
