# NEXVARY Security Diagnostics

Security Terminal & Diagnostics loads separately from the rest of the showcase and includes four explicit modes. Demo runs a labeled synthetic fixture. Manual Diagnostics shows a bilingual, read-only command registry. Local and Agent modes require an authorized host adapter before the browser enables execution. The browser passes an allowlisted preset ID and an abort signal. The adapter is responsible for authenticated server authorization, tenancy, cancellation and schema validation. The default showcase has no connected adapter.

## Optional local runner

On an explicitly authorized Linux machine, use the runner from a non-root operator account with access to the selected inputs.

```sh
node packages/security-engine/cli.mjs --authorized-local quick
```

Trusted local operator scope is asserted at the command line. The runner is separate from the browser build. It invokes no shell or network client. It uses a fixed set of local reads and reports aggregate observations about UID-zero accounts, Linux TCP listeners, load and uptime, and current-account SSH authorization file permissions. The SSH check reads metadata only. Its permission indicator does not audit authorized-key contents, SSH configuration, account histories or key provenance. A missing or unrecognized input yields unavailable and access refusal yields denied.

The runner caps each snapshot at 256 KiB and each per-check reporting deadline at 1.5 seconds. Canceled or timed-out checks remain distinguishable. The read loop checks the cancellation signal between reads. An individual kernel read may finish before it can observe cancellation.

## Approved baselines and optional runtime indicators

- `ssh-baseline` reads the current account's regular authorized-key file and compares SHA-256 fingerprints with an operator-supplied JSON array. Reports contain counts of recognized, new, missing and unparsed entries. Private keys, comments, options and raw key bytes are excluded. Review changes with the owner. A new public key alone does not establish compromise.
- `persistence-baseline` accepts a JSON object containing only approved `scheduler`, `legacy-startup` and `ssh-server` entries. Values are SHA-256 of authorized file bytes or `null` for expected absence. It reports aggregate changes and unreadable inputs. Service units, broader account baselines and system package history require additional collectors.
- `memory-indicators` reads the current process's Linux mapping metadata and counts anonymous executable or deleted executable mappings. It does not read memory contents, capture a dump, inspect other processes or identify malware. Optional forensic tooling requires separate authorization.
- Supply the local baseline JSON as the final argument for a baseline preset. A scheduled run requires an explicitly enabled operation plus an interval between one minute and one day and a finite run count. Scheduled results and review notices go to the supplied local callbacks.

## Optional authenticated agent and report store

The standalone agent requires mTLS, a trusted private CA, a pinned client certificate fingerprint and a per-client tenant and preset allowlist. It accepts an operation ID only. The agent enforces capped concurrency, request sizes, deadlines and cancellation on disconnect. Deploy it behind a private, least-privilege service boundary and separately approve each tenant's scope. No agent or report service is connected to the default showcase. A browser adapter should call its product backend, which then enforces its own identity and authorization before connecting to the agent.

The optional report store encrypts allowlisted evidence using AES-256-GCM and tenant-bound authenticated data. The storage directory must be private and the key must be externally provisioned. Report listing, retrieval and deletion from the agent use permissions bound to the peer certificate. Access to expired reports removes them. Hosts with physical deletion deadlines must also arrange periodic tenant-scoped sweeps. The library does not provision PKI, keys, alert transport or production hosts.

The runner performs read-only checks and offers no automatic remediation. The pinned Ubuntu and Debian test environments use simulated host inputs, temporary test certificates and isolated loopback traffic. No production machine was inspected.


## Optional open-source tools

These are candidates for isolated integrations. Resource assessments describe typical workload characteristics and are not benchmark measurements for a NEXVARY host. Benchmark each candidate against the target distribution, collection filters and deployment model before selecting it.

| Tool | Function and platform | Published licensing | Resources, privilege and fit | Privacy and accuracy limits |
| --- | --- | --- | --- | --- |
| [Lynis](https://github.com/CISOfy/lynis) | Configuration audits on Linux and Unix systems | GPL-3.0 | Short batch execution; elevated rights expand coverage. Suitable for small hosts and scheduled fleet jobs when bounded. | Reports may contain service names and file paths. A recommendation is not evidence of compromise. |
| [Wazuh](https://github.com/wazuh/wazuh/blob/main/LICENSE) | Endpoint and server monitoring with separately deployed components | AGPL-3.0-or-later engine, dual GPL-2.0/AGPL shared libraries, GPL-2.0 remainder per upstream | Continuous agent and separate manager/storage. Privileged collection varies. Favor managed fleet deployments. | Central data locality, access and retention require explicit design. Alerts depend on supported sources and tuning. |
| [osquery](https://github.com/osquery/osquery/blob/master/LICENSE) | Local system-state queries across supported Linux, macOS and Windows | Apache-2.0 or GPL-2.0 at the user’s choice | Individual queries can be lightweight; scheduled query breadth and tables determine privilege, frequency and cost. Suitable for scoped snapshots and managed fleets. | Table output may carry paths, users and process metadata. Platform table coverage differs. |
| [ClamAV](https://github.com/Cisco-Talos/clamav) | Signature scanning of local files, primarily on Unix-like systems with additional builds | GPL-2.0 per upstream repository | Signature updates, scans and resident databases use memory/I/O. Scope scans on constrained hosts; consider separate workers for large estates. | File contents must remain local by default. Coverage depends on current signatures, file format and scan limits; clean output is not proof of safety. |
| [YARA](https://github.com/VirusTotal/yara) | Rule matching against supported file or memory inputs across platforms | BSD-3-Clause | Cost grows with rule complexity and input size. Scoped file scans can fit small hosts. Inspection rights depend on inputs. | Compare only approved local inputs. Rule matches may be false positives and rule sets need provenance and review. |
| [AIDE](https://github.com/aide/aide) | File-integrity baselines on Linux/Unix | GPL-2.0 per upstream repository | Hashing requires file read access and scheduled disk I/O. Suitable for small or fleet hosts if allowlists stay tight. | Baselines and change paths are private; an authorized update may look identical to an unapproved change without change records. |
| [auditd](https://github.com/linux-audit/audit-userspace) | Linux kernel audit collection and user-space filtering | GPL-2.0 for main audit userspace repository; review per-library notices | Rule administration requires privileges and high-volume collection increases disk/CPU demand. Fit depends on filters and retention. | Audit events can expose commands, names and identifiers. Unsupported or unlogged events remain unknown. |
| [rkhunter](https://sources.debian.org/src/rkhunter/) | Heuristic Unix/Linux rootkit checks | GPL-2.0-or-later per Debian copyright | Batch resource use depends on enabled checks and filesystem. Use bounded runs on small hosts; privileges affect coverage. | Known tools and configuration changes can be flagged. Keep lists updated and corroborate indicators. |
| [chkrootkit](https://sources.debian.org/src/chkrootkit/) | Heuristic Linux/Unix signature and configuration checks | Mixed source notices, including BSD-2-Clause and GPL-2.0-or-later per Debian copyright | Lightweight batches for limited local hosts; some checks require additional permissions. Schedule separately at scale. | A finding can reflect expected system behavior. No automatic remedial integration is appropriate. |
| [Falco](https://github.com/falcosecurity/falco) | Runtime event detection on Linux and Kubernetes | Apache-2.0 | Continuous capture can be costly on busy nodes. Driver or eBPF deployment requires appropriate kernel privileges. Favor hosts with operational capacity and scoped rules. | Event payloads can include process or file metadata. Driver support and filtering affect detection; confirm alerts with independent evidence. |
| [Volatility 3](https://github.com/volatilityfoundation/volatility3/blob/develop/LICENSE.txt) | Offline analysis of acquired memory images, including Windows/Linux/macOS profiles where supported | Volatility Software License 1.0 | Analysis can be CPU, disk and RAM intensive. Acquisition requires separate approvals and is unsuitable for routine inline inspection. | Memory images can retain secrets. Keep forensic acquisition and analysis in a separately authorized encrypted evidence environment. |

No candidate is installed by the showcase or local runner.
