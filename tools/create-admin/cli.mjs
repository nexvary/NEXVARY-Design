#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  checkHost,
  fileTree,
  json,
  loadArchives,
  optionalPackages,
  packageNames,
  readJson,
  safePath,
  stat,
} from "./project.mjs";
import { mainSource } from "./template.mjs";
import { install, recover, replaceManaged, replacementBackup, rollback } from "./transaction.mjs";

const directory = dirname(fileURLToPath(import.meta.url));
const dist = join(directory, "dist");
const enums = {
  mode: ["create", "integrate"],
  template: ["essential", "operations", "analytics", "custom", "full"],
  backend: ["react-vite", "react-rest", "laravel-inertia"],
  locale: ["en", "ar"],
  theme: ["signature", "light", "dark", "command", "system"],
  channel: ["stable", "beta", "development", "enterprise"],
};
const string = { type: "string" };
const boolean = { type: "boolean" };
const templateModules = {
  essential: [],
  custom: [],
  full: Object.keys(optionalPackages),
  operations: ["authentication", "updates", "clock"],
  analytics: ["charts", "clock"],
};

function htmlPreferences({ locale, theme }) {
  return `lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}" data-theme="${theme}"`;
}

async function main() {
  const { values } = parseArgs({
    options: {
      target: string,
      name: string,
      slug: string,
      logo: string,
      modules: string,
      artifacts: string,
      mode: string,
      template: string,
      "clock-zone": string,
      "auth-path": string,
      "update-path": string,
      "clock-format": string,
      backend: string,
      locale: string,
      theme: string,
      channel: string,
      apply: boolean,
      "dry-run": boolean,
      rollback: boolean,
      recover: boolean,
      "replace-managed": boolean,
      help: boolean,
    },
  });
  if (values.help || !process.argv.slice(2).length) {
    process.stdout
      .write(`create-admin --target PATH [--mode create|integrate] [--backend react-vite|react-rest|laravel-inertia]
  [--name PRODUCT] [--slug PACKAGE] [--logo PATH] [--locale en|ar] [--theme signature|light|dark|command|system]
  [--template essential|operations|analytics|custom|full] [--clock-zone IANA_ZONE] [--clock-format h12|h23] [--auth-path /LOCAL/PATH] [--update-path /LOCAL/PATH]
  [--modules authentication,charts,clock,diagnostics,updates] [--channel stable|beta|development|enterprise]
  [--replace-managed] [--dry-run | --apply --artifacts CANDIDATE_DIRECTORY]
create-admin --target GENERATED_PATH --rollback [--apply]
create-admin --target INTERRUPTED_PATH --recover [--apply]
Outputs a JSON plan by default. Integrate creates a sidecar named nexvary-admin in the host.
`);
    return;
  }
  if (!values.target || (values.apply && values["dry-run"]))
    throw new Error("Supply a target and choose either dry run or apply.");
  const target = resolve(values.target);
  await safePath(target);
  if ([values.rollback, values.recover, values["replace-managed"]].filter(Boolean).length > 1)
    throw new Error("Choose rollback, recovery or managed replacement.");
  if (values.rollback || values.recover) {
    const action = values.recover ? "recover" : "rollback";
    const files = await (values.recover ? recover : rollback)(
      target,
      values.apply,
    );
    process.stdout.write(
      json({ action, applied: !!values.apply, target, files }),
    );
    return;
  }
  const settings = { productName: values.name ?? "NEXVARY Admin" };
  if (!settings.productName.trim() || settings.productName.length > 120)
    throw new Error("Product name must contain 1 to 120 characters.");
  const slug = values.slug ?? "nexvary-admin";
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(slug))
    throw new Error("Slug must contain lowercase letters, digits or hyphens.");
  for (const [key, options] of Object.entries(enums)) {
    const value = values[key] ?? options[0];
    if (!options.includes(value))
      throw new Error(`Unsupported ${key}: ${value}`);
    settings[key] = value;
  }
  const full = settings.template === "full";
  if (full && (settings.backend !== "react-vite" || settings.mode !== "create" || values.modules || values.logo ||
    values["auth-path"] || values["update-path"])) {
    throw new Error("Full creates the complete React/Vite console as a standalone application. Use custom for module, logo, endpoint or host integration options.");
  }
  const selected = [
    ...new Set(
      values.modules?.split(",") ?? templateModules[settings.template],
    ),
  ];
  const timeZone = values["clock-zone"] ?? (full ? "Africa/Cairo" : "");
  const hourCycle = values["clock-format"] ?? "h23";
  if (values["clock-zone"]) new Intl.DateTimeFormat("en", { timeZone });
  if (!["h12", "h23"].includes(hourCycle))
    throw new Error("Clock format must be h12 or h23.");
  if (
    values["auth-path"] &&
    (!selected.includes("authentication") ||
      !/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(values["auth-path"]))
  ) {
    throw new Error(
      "Use a root-relative auth path with the authentication module.",
    );
  }
  settings.clock = { timeZone, hourCycle };
  settings.authPath = values["auth-path"] ?? null;
  if (
    values["update-path"] &&
    (!selected.includes("updates") ||
      !/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(values["update-path"]))
  ) {
    throw new Error("Use a root-relative update path with the update module.");
  }
  settings.updatePath = values["update-path"] ?? null;
  for (const name of selected)
    if (!Object.hasOwn(optionalPackages, name))
      throw new Error(`Unsupported module: ${name}`);
  settings.modules = ["admin-core", "about", ...selected, ...(full
    ? ["tables", "templates", "workflows", "documentation", "security-center", "backup-recovery"] : [])];
  const destination =
    settings.mode === "integrate" ? join(target, "nexvary-admin") : target;
  if (settings.mode === "integrate") await checkHost(target, settings.backend);
  await safePath(destination);
  const replacing = values["replace-managed"] === true;
  const backup = replacementBackup(destination);
  await safePath(backup);
  const existing = await stat(destination);
  if (await stat(backup) && (replacing || !existing))
    throw new Error("A managed backup already exists for the destination.");
  if (replacing) await rollback(destination, false);
  else if (existing) throw new Error(`Destination already exists: ${destination}`);
  if (!(await stat(dirname(destination)))?.isDirectory())
    throw new Error("Destination parent must exist.");

  const manifest = await readJson(join(directory, "package.json"));
  const manifests = await readJson(join(dist, "packages.json"));
  const packages = full ? manifests.map(({ name }) => name).sort() : packageNames(manifests, selected, settings.backend);
  settings.designVersion = manifest.version;
  const files = await fileTree(join(dist, full ? "full" : settings.backend));
  const packageManifest = JSON.parse(files.get("package.json").toString());
  packageManifest.name = slug;
  const archives = values.artifacts
    ? await loadArchives(values.artifacts, packages, manifest.version)
    : undefined;
  for (const name of packages) {
    const archive = archives?.get(name);
    packageManifest.dependencies[name] = archive
      ? `file:.nexvary-packages/${archive.archive}`
      : manifest.version;
    if (archive)
      files.set(join(".nexvary-packages", archive.archive), archive.bytes);
  }

  let logo;
  if (!full && values.logo) {
    const input = resolve(values.logo);
    await safePath(input);
    const extension = extname(input).toLowerCase();
    const info = await stat(input);
    if (
      ![".png", ".webp", ".jpg", ".jpeg"].includes(extension) ||
      !info?.isFile() ||
      info.size > 2_000_000
    ) {
      throw new Error("Logo must be a PNG, WebP or JPEG file up to 2 MB.");
    }
    logo = `product-logo${extension}`;
    files.set(logo, await readFile(input));
  }

  if (!full && selected.includes("diagnostics")) {
    for (const name of ["diagnostics.tsx", "catalog.json"])
      files.set(name, await readFile(join(dist, name)));
    const tsconfig = JSON.parse(files.get("tsconfig.json").toString());
    tsconfig.compilerOptions.resolveJsonModule = true;
    files.set("tsconfig.json", json(tsconfig));
  }

  if (!full && selected.includes("updates")) {
    for (const name of ["update-center.tsx", "update-client.ts"])
      files.set(name, await readFile(join(dist, name)));
  }
  if (settings.backend === "laravel-inertia") {
    const view = join("resources", "views", "app.blade.php");
    files.set(
      view,
      files
        .get(view)
        .toString()
        .replace('lang="en"', htmlPreferences(settings)),
    );
  } else {
    files.set(
      "index.html",
      files
        .get("index.html")
        .toString()
        .replace('lang="en"', htmlPreferences(settings)),
    );
  }
  if (full) {
    files.set("README.md", "# NEXVARY Design full console\n\nRun npm install --ignore-scripts, npm run build, then npm run preview.\nRoutes use hashes, including #templates/roles. Authentication, updates and diagnostics use labelled local examples. See the distribution installation and integration guides for adapter contracts.\n");
  } else {
    for (const name of [
      "company.ts",
      "developer-about.tsx",
      "nexvary-corporate-seal.webp",
      "NEXVARY-BRAND.txt",
    ]) {
      files.set(name, await readFile(join(dist, name)));
    }
    files.set("installer.css", await readFile(join(directory, "installer.css")));
    files.set("main.tsx", mainSource(settings.backend, selected, logo));
    files.set(
      "README.md",
      [
        "# Admin starter",
        "",
        "Run `npm install --ignore-scripts` followed by `npm run build`.",
        settings.backend === "laravel-inertia"
          ? "Run `composer install --no-scripts` and then `php -S 127.0.0.1:8000 -t public public/router.php`. The example routes live in routes/web.php."
          : "Run `npm run dev` to start the local Vite development server.",
        "",
        "settings.ts records the locale, theme, template, modules, clock and preferred candidate channel. When an authentication path is configured, provide a current value in the nx-csrf-token meta element from the application server.",
        "In integration mode this starter lives in a sidecar directory. Connect its frontend, routes and adapters to the host application as needed.",
      ].join("\n") + "\n",
    );
  }
  files.set("package.json", json(packageManifest));
  files.set("settings.ts", `export const settings = ${JSON.stringify(settings, null, 2)} as const;\n`);
  let previous;
  if (values.apply) {
    if (!archives)
      throw new Error(
        "Applying a private candidate requires --artifacts and its SHA256SUMS.",
      );
    if (replacing) previous = await replaceManaged(destination, files);
    else await install(destination, files);
  }
  process.stdout.write(
    json({
      action: settings.mode,
      applied: !!values.apply,
      destination,
      ...(replacing && { backup: previous ?? join(backup, "previous") }),
      packages,
      modules: settings.modules,
      omittedModules: Object.keys(optionalPackages).filter((name) => !selected.includes(name)),
      template: settings.template,
      files: [...files.keys()].sort(),
    }),
  );
}

main().catch((error) => {
  process.stderr.write(`create-admin: ${error.message}\n`);
  process.exitCode = 1;
});
