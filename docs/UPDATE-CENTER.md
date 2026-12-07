# Update Center

The preview demonstrates stable, beta, development and enterprise channels. It displays installed and available versions, notes, maintenance state, the per-step update report, and installation or rollback history. It uses a local synthetic adapter with an explicit capability toggle.

## Adapter contract

A product supplies an initial status and an `UpdateSource`. `check` receives the selected channel and an abort signal. The last confirmed channel remains authoritative while a check is pending and after a failure. Notes are rendered as text.

The optional `run` callback accepts only installation or rollback, the version context, an abort signal and a status reporter. A pending action requires confirmation and a matching capability. Rollback availability and actual execution permission come from the release backend. The GUI displays data supplied by that backend and never chooses an installation package on its own.

The product release service owns the version compatibility rules, tenant and principal authorization, package integrity and provenance, backup, health checks and safe recovery. A live integration must verify each of these separately. The preview changes no packages or servers.

The packed `@nexvary/admin` package exports the release center and same-origin check adapter. Stage states include canceled and support safe failure codes for download interruption, integrity, storage and permission. Unknown failure detail stays outside the rendered report. Installation and rollback retain independent stage history.

Set `cancellableDownload` only when the backend permits aborting the install during download and guarantees cleanup. The UI exposes cancellation while download is running and later stages have not started. It preserves the prior installed version and discards late updates from the aborted operation. Installation and rollback still require authorization and confirmation. The service rechecks the exact release, user and current installation state when applying either operation.
