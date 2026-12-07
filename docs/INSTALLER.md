# Universal admin installer

The owner distribution provides Install, Start and Stop launchers for Windows and Linux. The `--template full` profile generates the complete standalone reference console. `--template custom` and existing profiles retain the smaller starter and sidecar paths. See the [Full Installation guide](FULL-INSTALLATION.md).

Use a matching candidate directory from the release engineering workflow. Build and pack the local installer with:

```sh
npm run build:installer
npm pack --pack-destination /path/to/candidate ./tools/create-admin
```

Install the tarball into a dedicated tooling folder with `npm install --ignore-scripts ./nexvary-create-admin-1.0.0-rc.3.tgz` and invoke its executable:

```sh
node_modules/.bin/create-admin --target ./admin --backend react-vite --locale ar
node_modules/.bin/create-admin --target ./admin --backend react-vite --locale ar \
  --name 'Operations' --theme dark --modules charts,clock \
  --artifacts /path/to/candidate --apply
```

The first command prints the path, file list and scoped packages. The second copies only the needed candidate archives and verifies them against the supplied checksum manifest before writing. The preferred release channel is optional. The project configuration records the language, theme and selected modules. Use `--logo` with a PNG, JPEG or WebP up to 2 MB. The official day and night backgrounds come from the admin package stylesheet. The approved corporate seal is served with the About the Developer section.

## Existing projects

`--mode integrate --target ./existing-app` reads the host manifests and plans a standalone `nexvary-admin` sidecar. It accepts the tested simple version forms for React 19.2 and up within 19, Vite 8, Laravel 13, and Inertia React 3. Complex package manager ranges and alternative integration structures require manual review. Connect the generated components or example routes to the host using the relevant integration guide. The sidecar strategy avoids editing host configuration and source files.

Supported optional modules are authentication UI, charts, clock, defensive diagnostics and the update center. Authentication and update controls need an application-owned adapter for production. Diagnostics in the starter includes demo and manual views. Remaining templates can be adopted individually using the component catalog. Central update preferences are stored locally with the generated configuration.

## Rollback

Use `--replace-managed` to replace an intact installer-owned project or sidecar. Preview the command without `--apply` to see the backup location. Applying requires verified archives and moves the previous installation to `.<target-name>.nexvary-backup/previous` beside the target. A partial write restores the previous files and receipt. A successful replacement retains the previous version and future replacements stop while that backup is present. Archive the backup separately before applying another replacement. An interrupted replacement can be inspected with `--recover` before applying recovery. Completed backups are retained separately from ordinary generated-file rollback.

If writing fails during generation, the installer removes files and directories it successfully created. After a successful generation, run `--target ./admin --rollback` to preview the operation and add `--apply` to remove the generated project. For integrations point the rollback at the sidecar. The receipt tracks generated file hashes. Modified files or extra entries cause rollback to stop so that user work can be retained. Package installation is a separate step. Installed dependencies and build outputs must be preserved elsewhere or removed before using the generated-file rollback.

Use a target directory under your control. A forcibly terminated process can leave an incomplete destination that requires inspection.

## Profiles and interrupted installations

The default `essential` profile installs AdminShell and About. The `operations` profile adds authentication, updates and the clock. The `analytics` profile adds charts and the clock. The `--modules` list can override a profile. Configure clock time zone and hour format independently. Use `--auth-path` to point the authentication module at an application-owned same-origin endpoint and supply a current anti-CSRF value in the host page. The generated site uses the official responsive backgrounds and includes the seal with the About view.

Generation creates a private journal before publishing files. Each write is synced and linked into its final file path without replacing existing files. If the process terminates after journaling, run `--target PATH --recover` to inspect generated files. Add `--apply` to remove them after matching their hashes. Recovery refuses if the original process may be active or a generated file has been edited. An interrupted recovery may leave its lock and require operator inspection. Sidecar mode does not modify existing host files, and the installer retains its isolated integration strategy.

For central update discovery, pass `--update-path /api/nexvary/releases` with the updates module. The browser consumes only the application-owned endpoint's presentation response. The service must verify signed packages and compatibility before exposing availability. Installation and rollback buttons remain disabled for this read-only adapter.
