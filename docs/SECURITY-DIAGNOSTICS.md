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

### Local network baseline

The optional `network-baseline` preset accepts a bounded JSON file selected by an authorized local operator. Supply `expectedTcpPorts`, an aggregate `firewall` snapshot with `inboundDefault` (`deny`, `allow` or `unknown`) and `ruleCount`, and `tlsCertificates` with local public PEM certificates. A missing firewall snapshot can be expressed as `null`. The runner reads the current Linux TCP tables and compares listener ports with the approved list. It checks public certificate validity dates offline. Output contains only counts, the default-policy category, and whether the supplied inputs leave coverage incomplete. Supply either the operator-approved aggregate `firewall` or a native nftables JSON snapshot as `firewallExport`. The offline parser counts direct input-chain rules and checks IPv4 and IPv6 default-policy coverage. It does not interpret rule expressions, jumps or host reachability. Certificate results cover dates alone. This preset opens no network connections and runs no shell commands.

The research inventory for P06A.11 contains eleven candidates. The existing criterion keeps its ID. The selected lab measurements are below. Redistribution still requires tool-specific licensing review.

### Selected tool measurement

YARA was selected for a one-shot file-rule experiment. The BSD-3-Clause engine permits optional use subject to its notices and any independent conditions attached to redistributed rules and bindings. It remains outside the runtime dependencies and received no production files. The structured-query experiment below covers osquery. The remaining nine tools are documented candidates.

The experiment used `yara-python==4.5.4` in a disposable Python 3.12 environment on Linux x86-64 as UID 1000. It compiled a rule matching a synthetic ASCII marker at byte offset zero, then scanned each of three 1 MiB synthetic files 20 times per run with a two-second timeout per match. The expected fixture and one benign near-match both began with the marker. The clean control did not. Three independent process runs measured wall-clock and process CPU with `perf_counter` and `getrusage`, peak RSS with `ru_maxrss`, and physical bytes with the `read_bytes` and `write_bytes` counters in `/proc/self/io`. Scan timing excluded fixture creation and rule compilation.

| Measure | Observed across three runs |
| --- | --- |
| Duration per 60 scans | 78.83–89.93 ms |
| Process CPU time | 79.23–90.28 ms |
| Process CPU relative to wall time | 100.4–100.6% |
| Peak RSS for the Python process and binding | 19,512–20,508 KiB |
| Physical disk I/O during scans | 0 bytes read and written in these warm-cache runs |
| Rule outcome | All 20 expected and all 20 benign near-matches matched in each run. The clean control matched zero times. |

The broad marker produced a deliberate false positive. A match therefore warrants review against an approved source and rule provenance. These measurements cover warm-cache file scans on one Linux workspace. Cold storage, other platforms, representative rule sets and resource profiles for other tools remain unqualified.

### Scoped diagnostics transport

Product servers can route same-origin diagnostic requests to `createScopedDiagnosticsService` in `packages/security-engine/service.mjs`. The gateway first verifies the session, origin and CSRF token, enforces a small JSON body limit, and supplies the authenticated context to the service. Expose only `capabilities` and `run`. Both operations validate the requested organization and workspace with the supplied authorization function. The service intersects the explicitly granted presets with the local operation registry on every request.

`agentFor` must resolve an authenticated connection for the authorized tenant, kept on the server. Keep certificate verification enabled and store client credentials server-side. Return no handle when the authorized connection is unavailable. The service checks the returned report's tenant and preset before returning a limited report to the browser. Propagate disconnect cancellation to the local runner or mTLS request. Applications define their own timeouts, rate limits, session integration and tenant-to-host access.

Use `connectDiagnostics` in `packages/security-diagnostics/service-client.ts` to discover authorized capabilities and obtain adapters for `SecurityDiagnostics`. The loopback HTTPS test exercises real local execution over synthetic host inputs and a real mTLS hop. It checks organization, workspace, CSRF, preset and certificate denial. The underlying mTLS fixture separately checks cancellation, concurrency and tenant-isolated report retrieval. The public showcase defaults to disconnected modes.

### Runtime baseline

The optional `runtime-baseline` preset accepts approved `maxOneMinuteLoad` and `minAvailableMemoryPercent` thresholds. It compares aggregate Linux load and available memory, and counts anonymous or deleted executable mappings of the diagnostic process itself. The output contains no filenames, addresses or memory contents. Observations outside the baseline require review. Process-wide behavior, scheduled services and broader host baselines remain outside this preset's coverage.

### Effective SSH settings

The `ssh-baseline` preset continues to accept a list of approved public-key fingerprints. It also accepts an object with `fingerprints`, an expected `policy` object and a bounded text `snapshot` of the effective SSH configuration supplied by the authorized host operator. The effective snapshot must correspond to the connection context being reviewed. The supported settings are `permitrootlogin`, `passwordauthentication`, `pubkeyauthentication`, `permitemptypasswords`, `kbdinteractiveauthentication` and `strictmodes`. The runner never runs SSH commands itself. Extended mode compares those controls, checks current-account public-key permissions and ownership, and counts local UID-zero accounts. Supply optional `accounts.uidZeroUsers` to compare their names with an authorized list and receive only unexpected and missing counts. It reports differences and missing input in aggregate. Host-account ownership, privilege sources outside the local account file, and deployment-specific conditional configuration still require host qualification.

### Defensive category coverage

The engine and bilingual chooser share the twelve-category registry. An authorized adapter can grant individual categories. Each request carries only a preset ID and scope. `baselineFor` supplies operator-approved input within the server or agent boundary. The CLI reads the same input from the operator-selected bounded baseline JSON file. Review applies to the supplied evidence and missing or malformed input can yield an unavailable result.

| Approved category | Operation | Bounded library evidence |
| --- | --- | --- |
| System health | `system-health` | Linux uptime, load and available memory compared with `maxOneMinuteLoad` and `minAvailableMemoryPercent` |
| SSH security | `ssh-baseline` | Current-account public-key fingerprints, file mode, owner and an approved effective settings snapshot |
| User and privilege review | `privilege-review` | `expected` and `observed` membership rows with opaque `id` and `source` (`local-group`, `sudo`, `directory-role`), reporting aggregate additions, removals and source changes |
| File permissions | `file-permissions` | `expected` rows with `id`, numeric `mode` and `uid`. Fixed file IDs are `local-accounts`, `local-groups`, `scheduler` and `ssh-server`. Only metadata is read |
| Process and runtime indicators | `runtime-baseline` | Aggregate load and memory plus executable mapping indicators from the diagnostic process |
| Memory mapping indicators | `memory-indicators` | Counts of anonymous or deleted executable mappings for the diagnostic process |
| Persistence indicators | `persistence-baseline` | Digest comparison for a fixed set of approved files |
| Services and scheduled tasks | `service-inventory` | `expected` and `observed` rows with an opaque `id`, `kind` (`service` or `scheduled-task`) and boolean `enabled` |
| Local network posture | `network-baseline` | Local TCP listener counts and unexpected ports against an approved list |
| Firewall configuration | `firewall-posture` | The same approved aggregate or native-format nftables export used by the local network baseline |
| TLS configuration | `tls-posture` | Offline validity dates for `tlsCertificates` and review of the reported `minimumProtocol` (`TLSv1` through `TLSv1.3`) |
| Software integrity and malware indicators | `software-integrity` | `expected` and `observed` rows with opaque `id` and `sha256`. An observed row also has a scanner assessment (`clear`, `indicator` or `unavailable`) |

The privilege, service and software inventories use trusted snapshots from operators or consuming backends. Expected and observed arrays are limited to 512 rows. Inventory IDs and hashes stay out of returned and stored reports. Snapshot provenance, system-specific inventory collection, live TLS policy, full firewall rule interpretation and optional classifier qualification are deployment concerns. A scanner indicator calls for review. It does not establish compromise.

The registry and category suites exercise real calls against synthetic local inputs and a loopback mTLS agent, including per-preset authorization, repository report storage, redaction, cancellation and unavailable evidence. Browser fixtures verify bilingual options and inaccessible result states. See [the acceptance matrix](ACCEPTANCE-MATRIX.md) for the tested revisions.

### Selected structured-query measurement

The second experiment used the upstream osquery 5.24.1 Linux x86-64 binary. SHA-256 of the downloaded archive was `31435ee69c43449eba612d0f3df3f2bccfe59805ab9a14fadc550bdc34814f2e`, matching the digest in the upstream release. It ran as UID 1000 in the isolated workspace with ephemeral storage, logging, events and extensions disabled. It used a SQL `VALUES` fixture containing one approved privileged account, one unexpected privileged account and one ordinary account. No operating-system tables or product data were queried. It remains optional and outside distribution. Redistribution would require a selected upstream license, required notices and an independent review of bundled dependencies.

Each of three runs measured one fresh invocation with an eight-second lab timeout. Process resource accounting used `getrusage(RUSAGE_CHILDREN)`. Reported I/O counters are block input and output operations credited by the OS.

| Measure | Observed across three runs |
| --- | --- |
| Invocation duration | 240.64–257.23 ms |
| Process CPU time | 40.25–56.46 ms |
| Process CPU relative to wall time | 16.7–21.9% |
| Peak RSS | 43,912–44,240 KiB |
| Block I/O | 0–16 input operations and 48–64 output operations |
| Classification | The UID-only rule flagged two rows, including the approved one. Comparing the fixture approval reduced the review count to one. |

For routine diagnostics, the candidate use is a bounded local query pack with explicit tables and an approved account baseline. Central telemetry or privileged tables would change the privacy and resource profile. The measured queries qualify only these controlled conditions.
