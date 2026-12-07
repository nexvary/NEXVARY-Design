import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { dirname, join, parse, resolve } from "node:path";

export const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const json = (value) => JSON.stringify(value, null, 2) + "\n";
export const readJson = async (path) =>
  JSON.parse(await readFile(path, "utf8"));
export const stat = async (path) =>
  lstat(path).catch((error) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });

export async function safePath(path) {
  for (let cursor = path; ; cursor = dirname(cursor)) {
    if ((await stat(cursor))?.isSymbolicLink())
      throw new Error(`Symbolic links are unsupported: ${cursor}`);
    if (cursor === parse(cursor).root) break;
  }
}

export async function fileTree(
  directory,
  prefix = "",
  directories = new Set(),
) {
  const results = new Map();
  for (const item of await readdir(join(directory, prefix), {
    withFileTypes: true,
  })) {
    const name = join(prefix, item.name);
    if (item.isDirectory()) {
      directories.add(join(directory, name));
      for (const [path, content] of await fileTree(
        directory,
        name,
        directories,
      ))
        results.set(path, content);
    } else if (item.isFile()) {
      results.set(name, await readFile(join(directory, name)));
    } else {
      throw new Error(`Unsupported entry: ${name}`);
    }
  }
  return results;
}

export const optionalPackages = {
  authentication: "@nexvary/auth-ui",
  charts: "@nexvary/charts",
  clock: "@nexvary/admin",
  diagnostics: null,
  updates: null,
};

export function packageNames(manifests, selected, backend) {
  const packages = new Set([
    "@nexvary/admin",
    "@nexvary/icons",
    "@nexvary/ui",
    "@nexvary/tokens",
  ]);
  if (backend === "laravel-inertia") {
    packages.add("@nexvary/inertia");
  }
  for (const module of selected)
    if (optionalPackages[module]) packages.add(optionalPackages[module]);
  for (const name of packages) {
    const entry = manifests.find((manifest) => manifest.name === name);
    if (!entry) throw new Error(`Missing bundled manifest for ${name}`);
    for (const dep of Object.keys(entry.dependencies ?? {}))
      if (dep.startsWith("@nexvary/")) packages.add(dep);
  }
  return [...packages].sort();
}

export async function checkHost(target, backend) {
  const path = join(target, "package.json");
  await safePath(path);
  const manifest = await readJson(path);
  const dependencies = {
    ...manifest.devDependencies,
    ...manifest.dependencies,
  };
  for (const name of ["react", "react-dom"]) {
    if (
      !/^(?:[~^]?19\.(?:[2-9]|[1-9]\d+)\.\d+)$/.test(dependencies[name] ?? "")
    ) {
      throw new Error(
        `Existing project must declare a React 19.2 or later minor version for ${name}.`,
      );
    }
  }
  if (backend !== "laravel-inertia") {
    if (!/^[~^]?8(?:\.\d+(?:\.\d+)?)?$/.test(dependencies.vite ?? ""))
      throw new Error("Existing React project must declare Vite 8.");
    return;
  }
  const composerPath = join(target, "composer.json");
  await safePath(composerPath);
  const composer = await readJson(composerPath);
  if (
    !/^[~^]?13(?:\.\d+(?:\.\d+)?)?$/.test(
      composer.require?.["laravel/framework"] ?? "",
    ) ||
    !/^[~^]?3(?:\.\d+(?:\.\d+)?)?$/.test(dependencies["@inertiajs/react"] ?? "")
  ) {
    throw new Error(
      "Existing Laravel project must declare Laravel 13 and Inertia React 3.",
    );
  }
}

export async function loadArchives(input, names, version) {
  const directory = resolve(input);
  await safePath(directory);
  const sumsPath = join(directory, "SHA256SUMS");
  await safePath(sumsPath);
  const sums = new Map();
  for (const line of (await readFile(sumsPath, "utf8")).trim().split("\n")) {
    const match = /^([a-f0-9]{64})  ([a-z\d][a-z\d._-]+)$/i.exec(line);
    if (!match || sums.has(match[2])) throw new Error("Invalid SHA256SUMS.");
    sums.set(match[2], match[1]);
  }
  const archives = new Map();
  for (const name of names) {
    const archive = `${name.slice(1).replace("/", "-")}-${version}.tgz`;
    const path = join(directory, archive);
    await safePath(path);
    const info = await stat(path);
    if (!info?.isFile() || info.size > 32 * 1024 * 1024)
      throw new Error(`Invalid archive: ${archive}`);
    const bytes = await readFile(path);
    if (hash(bytes) !== sums.get(archive))
      throw new Error(`Checksum mismatch: ${archive}`);
    archives.set(name, { archive, bytes });
  }
  return archives;
}
