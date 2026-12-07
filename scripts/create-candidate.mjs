import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

function npm(args, options) {
  // npm.cmd is a shell shim on Windows. Use the JavaScript CLI with argv intact.
  const npmCli = process.env.npm_execpath;
  if (npmCli || process.platform === "win32")
    return execFileSync(
      process.execPath,
      [
        npmCli ??
          join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"),
        ...args,
      ],
      options,
    );
  return execFileSync("npm", args, options);
}

const project = JSON.parse(await readFile("package.json", "utf8"));
const commit = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const output = resolve(process.argv[2] ?? "package-artifacts");
const version = /^\d+\.\d+\.\d+(?:-[a-z\d.-]+)?$/i;
if (!version.test(project.version))
  throw new Error("Expected a semantic candidate version.");
await mkdir(output);
const packages = [];

for (const workspace of project.workspaces) {
  const manifest = JSON.parse(
    await readFile(join(workspace, "package.json"), "utf8"),
  );
  if (manifest.version !== project.version)
    throw new Error(`Package version mismatch: ${manifest.name}`);
  const [artifact] = JSON.parse(
    npm(["pack", "--json", "--pack-destination", output], {
      cwd: resolve(workspace),
      encoding: "utf8",
    }),
  );
  if (
    !artifact.files.some(({ path }) => path === "dist/index.js") ||
    !artifact.files.some(({ path }) => path === "dist/types/index.d.ts")
  ) {
    throw new Error(`Candidate missing compiled outputs: ${manifest.name}`);
  }
  packages.push({
    name: manifest.name,
    version: manifest.version,
    archive: artifact.filename,
    integrity: artifact.integrity,
  });
}

execFileSync(process.execPath, ["scripts/build-installer.mjs"]);
const installerPath = resolve("tools/create-admin");
const installerManifest = JSON.parse(
  await readFile(join(installerPath, "package.json"), "utf8"),
);
if (
  installerManifest.version !== project.version ||
  installerManifest.private !== true
) {
  throw new Error(
    "The local installer must be private and match the candidate version.",
  );
}
const [installerArchive] = JSON.parse(
  npm(["pack", "--json", "--pack-destination", output], {
    cwd: installerPath,
    encoding: "utf8",
  }),
);
for (const required of [
  "cli.mjs",
  "dist/packages.json",
  "dist/NEXVARY-BRAND.txt",
  "dist/full/apps/admin-showcase/src/main.tsx",
  "dist/full/public/brand/nexvary-corporate-seal.webp",
]) {
  if (!installerArchive.files.some(({ path }) => path === required))
    throw new Error(`Installer missing ${required}`);
}
const installer = {
  name: installerManifest.name,
  version: installerManifest.version,
  archive: installerArchive.filename,
  integrity: installerArchive.integrity,
};

const sbom = npm(
  [
    "sbom",
    "--sbom-format",
    "cyclonedx",
    "--workspaces",
    "--include-workspace-root",
    "--omit=dev",
  ],
  { encoding: "utf8" },
);
const parsed = JSON.parse(sbom);
if (parsed.bomFormat !== "CycloneDX" || !Array.isArray(parsed.components))
  throw new Error("Invalid candidate SBOM.");
await writeFile(
  join(output, "sbom.cdx.json"),
  JSON.stringify(parsed, null, 2) + "\n",
  { flag: "wx" },
);
await writeFile(
  join(output, "candidate.json"),
  JSON.stringify(
    { version: project.version, commit, packages, installer },
    null,
    2,
  ) + "\n",
  { flag: "wx" },
);
await writeFile(
  join(output, "RELEASE-NOTES.md"),
  `# NEXVARY Design ${project.version} candidate\n\nCommit: ${commit}\n\nBuild artifacts for engineering review. The manifest and checksum file identify the exact build. GitHub Actions records browser, accessibility, dependency and consumer verification for the matching run. See CHANGELOG.md and docs/ACCEPTANCE-MATRIX.md at this commit for scope and open criteria. Connected production services and the stable release require separate validation and owner approval.\n`,
  { flag: "wx" },
);
const checksums = [];
for (const file of (await readdir(output)).sort()) {
  const contents = await readFile(join(output, file));
  checksums.push(
    `${createHash("sha256").update(contents).digest("hex")}  ${file}`,
  );
}
await writeFile(join(output, "SHA256SUMS"), checksums.join("\n") + "\n", {
  flag: "wx",
});
process.stdout.write(
  `Built ${packages.length} library candidates, the local installer and ${parsed.components.length} SBOM components.\n`,
);
