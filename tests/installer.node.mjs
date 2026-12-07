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
import { install, rollback } from "../tools/create-admin/transaction.mjs";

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
  await symlink(host, join(host, "nexvary-admin"));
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
        ["nested/first.txt", "new nested file"],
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
  await install(output, new Map([["nested/file.txt", "generated"]]));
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
