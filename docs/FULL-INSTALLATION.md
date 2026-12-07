# Full installation

`@nexvary/create-admin --template full` generates the complete NEXVARY reference console in a standalone React/Vite application. It consumes the packaged NEXVARY libraries and shares the approved showcase entry, CSS and route definitions. All 34 templates support direct links of the form `#templates/roles` and remain discoverable through the Templates selector. The owner default clock uses Africa/Cairo. Locale, appearance and clock can be changed from the console.

## Profiles

| Profile | Use |
| --- | --- |
| `full` | Recommended for a new full console. Includes every library and the existing route and template catalogs. |
| `essential` | Minimal admin shell and About page. Remains the compatibility default on the CLI. |
| `operations`, `analytics` | Existing starter profiles. |
| `custom` and `--modules` | Select optional functionality and inspect the included and omitted modules with a dry run. |
| `--mode integrate` | Retains the React/Vite, React/REST and Laravel/Inertia sidecar contracts. Uses the existing compatible profiles. |

The dedicated Full profile creates a new standalone React/Vite application. Existing hosts can consume its packaged modules separately using the integration guide.

## Owner bundle

Extract the whole bundle and start `Install-NEXVARY-Design.cmd` or `bash install.sh`. The launcher checks Node.js and filenames against the bundled SHA-256 inventory, asks for the destination, profile, locale and theme, installs dependencies with package lifecycle scripts disabled, and opens the browser after a successful build. npm needs either cached dependencies or registry access. The supplied artifact and checksum manifest should be obtained from the same trusted review run. Windows can add a shortcut with separate consent. Use the installed Start and Stop scripts to manage a process bound to `127.0.0.1` on a dynamically assigned port.

The owner installer refuses an occupied destination. Upgrades use a new directory so the earlier working application and its files remain available. Close the new preview and start the old application to roll back. `--replace-managed` and `--recover` remain available in the programmatic CLI for intact managed trees, subject to its receipt, confirmation and backup requirements. Built owner applications are upgraded side by side because dependencies and compiled files fall outside the managed receipt.

## Demo and service connections

The dashboard, templates, charts, tables, clock, settings and About page operate with local presentation data. The reference sign-in, password reset/change, MFA, passkeys, sessions and recovery screens use a labelled demo adapter. Release history, progress, backup and rollback represent local examples. Full installation exposes the installed design version separately from fictional available updates.

The twelve defensive diagnostic categories have local, clearly synthetic demonstration responses. Local and agent runs remain disabled until the host supplies an authenticated, scoped `DiagnosticsAdapter` in the full application's `configureInstallation` entry. Its `authorizedPresetIds` and abortable `run` method receive named presets. The browser never runs host commands. An authorized host is responsible for enforcement, redaction and bounded evidence. Template hosts can provide a `TemplateService` with scoped reads and explicitly authorized actions in the same entry configuration. Production authentication and update deployments use the typed `AuthAdapter`, passkey ceremony and `UpdateSource` interfaces from the integration guide. Credential handling, signing keys and application deployment belong to the adopting service.
