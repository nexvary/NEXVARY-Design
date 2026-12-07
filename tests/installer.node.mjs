import { execFileSync } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { hash, loadArchives } from "../tools/create-admin/project.mjs";
import { install, recover, replaceManaged, replacementBackup, rollback } from "../tools/create-admin/transaction.mjs";

const cli = resolve("tools/create-admin/cli.mjs");
const testFlags = { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
const run = (...args) =>
  JSON.parse(execFileSync(process.execPath, [cli, ...args], testFlags));

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "nexvary-installer-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test("plans all three backends and only requests packages needed by the selected modules", async (t) => {
  const root = await fixture(t);
  for (const backend of ["react-vite", "react-rest", "laravel-inertia"]) {
    const target = join(root, backend);
    const bare = run("--target", target, "--backend", backend, "--dry-run");
    const full = run(
      "--target",
      target,
      "--backend",
      backend,
      "--modules",
      "authentication,charts,clock,diagnostics,updates",
    );
    assert.deepEqual(bare.modules, ["admin-core", "about"]);
    assert(!bare.files.includes("diagnostics.tsx"));
    assert(!bare.files.includes("update-center.tsx"));
    assert(full.files.includes("update-center.tsx"));
    assert(full.files.includes("diagnostics.tsx"));
    assert(full.packages.includes("@nexvary/charts"));
    assert(!bare.packages.includes("@nexvary/charts"));
    assert(bare.files.includes("nexvary-corporate-seal.webp"));
  }
  assert.deepEqual(await readdir(root), []);
});

test("plans an isolated integration and refuses incompatible, symlinked or occupied destinations", async (t) => {
  const host = await fixture(t);
  const file = join(host, "package.json");
  await writeFile(
    file,
    '{"dependencies":{"react":"^18.0.0","react-dom":"^18.0.0","vite":"^8.0.0"}}',
  );
  assert.throws(
    () => run("--target", host, "--mode", "integrate"),
    /React 19.2/,
  );
  const compatible =
    '{"dependencies":{"react":"^19.2.0","react-dom":"~19.2.0","vite":"^8.0.0","@inertiajs/react":"^3.0.0"}}';
  await writeFile(file, compatible);
  await writeFile(
    join(host, "composer.json"),
    '{"require":{"laravel/framework":"^13.0"}}',
  );
  for (const backend of ["react-vite", "react-rest", "laravel-inertia"]) {
    assert.equal(
      run("--target", host, "--mode", "integrate", "--backend", backend)
        .destination,
      join(host, "nexvary-admin"),
    );
  }
  assert.equal(await readFile(file, "utf8"), compatible);
  assert.throws(() => run("--target", host, "--apply"), /already exists/);
  await symlink(host, join(host, "nexvary-admin"), "junction");
  assert.throws(
    () => run("--target", host, "--mode", "integrate"),
    /Symbolic links/,
  );
  assert.equal(await readFile(file, "utf8"), compatible);
});

test("rolls back after a partial write failure while preserving existing host files", async (t) => {
  const host = await fixture(t);
  const output = join(host, "sidecar");
  await writeFile(join(host, "original.txt"), "original");
  await assert.rejects(
    install(
      output,
      new Map([
        ["first.txt", "new file"],
        [join("nested", "first.txt"), "new nested file"],
        ["nested", "directory collision"],
      ]),
    ),
  );
  assert.deepEqual(await readdir(host), ["original.txt"]);
  assert.equal(await readFile(join(host, "original.txt"), "utf8"), "original");
  await assert.rejects(
    install(output, new Map([["../original.txt", "invalid"]])),
    /Invalid generated path/,
  );
});

test("requires confirmation for rollback and preserves edits and unexpected directories", async (t) => {
  const host = await fixture(t);
  const output = join(host, "sidecar");
  await install(output, new Map([[join("nested", "file.txt"), "generated"]]));
  assert.deepEqual(await rollback(output, false), [join("nested", "file.txt")]);
  const file = join(output, "nested/file.txt");
  await writeFile(file, "edited");
  await assert.rejects(rollback(output, true), /changed/);
  assert.equal(await readFile(file, "utf8"), "edited");
  await writeFile(file, "generated");
  await mkdir(join(output, "new-directory"));
  await assert.rejects(rollback(output, true), /Unexpected directories/);
  assert.equal(await readFile(file, "utf8"), "generated");
  await rm(join(output, "new-directory"), { recursive: true });
  await rollback(output, true);
  assert.deepEqual(await readdir(host), []);
});

test("rejects modified and symlinked dependency archives before installation", async (t) => {
  const path = await fixture(t);
  const archive = "nexvary-admin-0.0.0.tgz";
  await writeFile(join(path, archive), "artifact");
  await writeFile(
    join(path, "SHA256SUMS"),
    `${hash("artifact")}  ${archive}\n`,
  );
  assert.equal((await loadArchives(path, ["@nexvary/admin"], "0.0.0")).size, 1);
  await writeFile(join(path, archive), "changed");
  await assert.rejects(
    loadArchives(path, ["@nexvary/admin"], "0.0.0"),
    /Checksum mismatch/,
  );
  await rm(join(path, archive));
  await symlink(join(path, "SHA256SUMS"), join(path, archive));
  await assert.rejects(
    loadArchives(path, ["@nexvary/admin"], "0.0.0"),
    /Symbolic links/,
  );
});

test("installer profiles and clock defaults are validated before writing", async (t) => {
  const root = await fixture(t);
  const target = join(root, "panel");
  const operations = run(
    "--target",
    target,
    "--template",
    "operations",
    "--clock-zone",
    "Africa/Cairo",
    "--clock-format",
    "h12",
    "--auth-path",
    "/api/account/session",
  );
  assert.equal(operations.template, "operations");
  assert(operations.modules.includes("clock"));
  assert(operations.modules.includes("updates"));
  assert(operations.modules.includes("authentication"));
  assert(!operations.modules.includes("diagnostics"));
  assert.throws(
    () => run("--target", target, "--clock-zone", "Invalid/Zone"),
    /time zone/i,
  );
  assert.throws(
    () =>
      run(
        "--target",
        target,
        "--template",
        "operations",
        "--auth-path",
        "//wrong.invalid",
      ),
    /root-relative/,
  );
  assert.deepEqual(await readdir(root), []);
});

test("interrupted-install recovery preserves live installers and refuses edits before removing journaled files", async (t) => {
  const host = await fixture(t);
  const root = join(host, "nexvary-admin");
  await mkdir(root);
  await mkdir(join(root, "assets"));
  const progress = join(root, ".nexvary-install-progress.json");
  const pending = join(root, ".nexvary-install-pending");
  const installed = join(root, "main.tsx");
  const plan = {
    version: 1,
    pid: process.pid,
    files: {
      "main.tsx": hash("generated"),
      [join("assets", "data")]: hash("later"),
    },
  };
  await writeFile(progress, JSON.stringify(plan));
  await writeFile(installed, "generated");
  await writeFile(pending, "partially written fixture");
  await writeFile(join(host, "keep.txt"), "host original");
  assert.throws(
    () => run("--target", root, "--recover"),
    /may still be running/,
  );
  const releasedPid = Number(
    execFileSync(process.execPath, ["-p", "process.pid"], {
      encoding: "utf8",
    }).trim(),
  );
  await writeFile(progress, JSON.stringify({ ...plan, pid: releasedPid }));
  assert.throws(
    () => run("--target", root, "--rollback"),
    /requires --recover/,
  );
  assert.deepEqual(run("--target", root, "--recover").files, ["main.tsx"]);
  await writeFile(installed, "user edited");
  assert.throws(
    () => run("--target", root, "--recover", "--apply"),
    /edited file prevents/,
  );
  assert.equal(await readFile(installed, "utf8"), "user edited");
  await writeFile(installed, "generated");
  assert.equal(run("--target", root, "--recover", "--apply").applied, true);
  assert.deepEqual(await readdir(host), ["keep.txt"]);
  assert.equal(await readFile(join(host, "keep.txt"), "utf8"), "host original");
});

test("managed replacement restores the exact approved starter after a partial failure", async (t) => {
  const host = await fixture(t);
  const output = join(host, "nexvary-admin");
  const original = new Map([["original.txt", "original bytes"], [join("nested", "state.txt"), "old state"]]);
  await writeFile(join(host, "host.config"), "host owned");
  await install(output, original);
  const originalReceipt = await readFile(join(output, ".nexvary-install.json"));
  const planned = run("--target", output, "--replace-managed", "--dry-run");
  assert.equal(planned.applied, false);
  assert.equal(planned.backup, join(replacementBackup(output), "previous"));
  await assert.rejects(replaceManaged(output, new Map([
    ["temporary.txt", "wrote this before failing"], [join("sub", "one.txt"), "nested"], ["sub", "collision"],
  ])));
  for (const [name, contents] of original) assert.equal(await readFile(join(output, name), "utf8"), contents);
  assert.deepEqual(await readFile(join(output, ".nexvary-install.json")), originalReceipt);
  assert.deepEqual((await readdir(host)).sort(), ["host.config", "nexvary-admin"]);
  assert.equal(await readFile(join(host, "host.config"), "utf8"), "host owned");
});

test("managed replacement retains a previous version and refuses to overwrite unrecognized files", async (t) => {
  const host = await fixture(t);
  const output = join(host, "nexvary-admin");
  await install(output, new Map([["state.txt", "original"]]));
  await writeFile(join(output, "state.txt"), "user edit");
  await assert.rejects(replaceManaged(output, new Map([["state.txt", "replacement"]])), /changed/);
  assert.equal(await readFile(join(output, "state.txt"), "utf8"), "user edit");
  await writeFile(join(output, "state.txt"), "original");
  const backup = await replaceManaged(output, new Map([["state.txt", "replacement"]]));
  assert.equal(await readFile(join(backup, "state.txt"), "utf8"), "original");
  assert.equal(await readFile(join(output, "state.txt"), "utf8"), "replacement");
  assert.deepEqual(await rollback(backup, false), ["state.txt"]);
  await assert.rejects(replaceManaged(output, new Map([["state.txt", "again"]])), /exist/i);
});

test("interrupted managed recovery previews and restores a retained starter when its target is absent", async (t) => {
  const host = await fixture(t);
  const output = join(host, "nexvary-admin");
  const backup = replacementBackup(output);
  await mkdir(backup);
  const old = join(backup, "previous");
  await install(old, new Map([["state.txt", "previous version"]]));
  await writeFile(join(backup, "owner.json"), JSON.stringify({ version: 1, pid: 2147483647, target: "nexvary-admin" }));
  assert.deepEqual(await recover(output, false), ["state.txt"]);
  assert.deepEqual(await readdir(host), [".nexvary-admin.nexvary-backup"]);
  assert.deepEqual(await recover(output, true), ["state.txt"]);
  assert.equal(await readFile(join(output, "state.txt"), "utf8"), "previous version");
  assert.deepEqual(await readdir(host), ["nexvary-admin"]);
});
