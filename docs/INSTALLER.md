# Universal admin installer

Use a matching candidate directory from the release engineering workflow. Build and pack the local installer with:

```sh
npm run build:installer
npm pack --pack-destination /path/to/candidate ./tools/create-admin
```

Install the tarball into a dedicated tooling folder with `npm install --ignore-scripts ./nexvary-create-admin-0.0.0.tgz` and invoke its executable:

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

If writing fails during generation, the installer removes files and directories it successfully created. After a successful generation, run `--target ./admin --rollback` to preview the operation and add `--apply` to remove the generated project. For integrations point the rollback at the sidecar. The receipt tracks generated file hashes. Modified files or extra entries cause rollback to stop so that user work can be retained. Package installation is a separate step. Installed dependencies and build outputs must be preserved elsewhere or removed before using the generated-file rollback.

Use a target directory under your control. A forcibly terminated process can leave an incomplete destination that requires inspection.
