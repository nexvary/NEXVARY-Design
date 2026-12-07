import { link, mkdir, open, readFile, rename, rmdir, unlink } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileTree, hash, json, readJson, safePath, stat } from "./project.mjs";

const receipt = ".nexvary-install.json";
const progress = ".nexvary-install-progress.json";
const pending = ".nexvary-install-pending";
const recoveryLock = ".nexvary-install-recovery";
const replacementOwner = "owner.json";
const replacementOriginal = "previous";
const replacementComplete = "complete";

export const replacementBackup = (root) =>
  join(dirname(root), `.${basename(root)}.nexvary-backup`);

function expectedPath(root, name) {
  const rel = relative(root, join(root, name));
  if (
    !rel ||
    rel !== name ||
    isAbsolute(name) ||
    rel === ".." ||
    rel.startsWith(`..${sep}`)
  ) {
    throw new Error(`Invalid generated path: ${name}`);
  }
  return join(root, name);
}

function expectedDirs(root, names) {
  const dirs = new Set([root]);
  for (const name of names) {
    for (
      let directory = dirname(expectedPath(root, name));
      !dirs.has(directory);
      directory = dirname(directory)
    ) {
      dirs.add(directory);
    }
  }
  return dirs;
}

async function clean(root, files, dirs) {
  for (const name of [...files].reverse()) await unlink(join(root, name));
  const deepFirst = [...dirs].sort(
    (a, b) => b.split(sep).length - a.split(sep).length,
  );
  for (const directory of deepFirst) await rmdir(directory);
}

async function writeDurable(file, data, register) {
  const output = await open(file, "wx", 0o600);
  try {
    register();
    await output.writeFile(data);
    await output.sync();
  } finally {
    await output.close();
  }
}

export async function install(root, files) {
  const reserved = [receipt, progress, pending, recoveryLock];
  const hashes = Object.fromEntries(
    Array.from(files, ([name, data]) => {
      expectedPath(root, name);
      if (reserved.includes(name.split(sep)[0]))
        throw new Error("Reserved installer metadata path.");
      return [name, hash(data)];
    }),
  );

  await safePath(root);
  await mkdir(root, { mode: 0o700 });
  const dirs = new Set([root]);
  const written = new Set();
  async function ensure(path) {
    if (dirs.has(path)) return;
    await ensure(dirname(path));
    await mkdir(path);
    dirs.add(path);
  }

  try {
    await writeDurable(
      join(root, progress),
      json({ version: 1, pid: process.pid, files: hashes }),
      () => written.add(progress),
    );
    for (const [name, data] of [...files, [receipt, json(hashes)]]) {
      const path = join(root, name);
      const staged = join(root, pending);
      await ensure(dirname(path));
      await writeDurable(staged, data, () => written.add(pending));
      await link(staged, path);
      written.add(name);
      await unlink(staged);
      written.delete(pending);
    }
    await unlink(join(root, progress));
  } catch (error) {
    await clean(
      root,
      [...written].filter((name) => name !== progress),
      [...dirs].filter((directory) => directory !== root),
    );
    if (written.has(progress)) await unlink(join(root, progress));
    await rmdir(root);
    throw error;
  }
}

function stillRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code !== "ESRCH";
  }
}

async function recoverNewInstall(root, apply) {
  await safePath(root);
  const journalPath = join(root, progress);
  if (!(await stat(journalPath))?.isFile())
    throw new Error("No interrupted installer journal was found.");
  const journal = await readJson(journalPath);
  if (
    journal.version !== 1 ||
    !Number.isSafeInteger(journal.pid) ||
    journal.pid < 1 ||
    !journal.files ||
    typeof journal.files !== "object" ||
    Array.isArray(journal.files) ||
    Object.values(journal.files).some((value) => !/^[a-f0-9]{64}$/.test(value))
  ) {
    throw new Error("Invalid installer journal.");
  }
  if (stillRunning(journal.pid))
    throw new Error("The installer process may still be running.");

  const validDirs = expectedDirs(root, Object.keys(journal.files));
  const observedDirs = new Set();
  const files = await fileTree(root, "", observedDirs);
  const paths = [];
  for (const [name, bytes] of files) {
    if (name === pending || name === progress) continue;
    const expected =
      name === receipt ? hash(json(journal.files)) : journal.files[name];
    if (!expected || hash(bytes) !== expected)
      throw new Error("Unrecognized or edited file prevents recovery.");
    paths.push(name);
  }
  if ([...observedDirs].some((directory) => !validDirs.has(directory)))
    throw new Error("Unexpected directories prevent recovery.");
  if (apply) {
    const lock = join(root, recoveryLock);
    await mkdir(lock);
    try {
      for (const [name, bytes] of files) {
        const current = await readFile(expectedPath(root, name));
        if (hash(current) !== hash(bytes))
          throw new Error("Project changed during recovery.");
      }
      await clean(
        root,
        [...files.keys()].filter((name) => name !== progress),
        observedDirs,
      );
      await unlink(journalPath);
    } finally {
      await rmdir(lock);
    }
    await rmdir(root);
  }
  return paths;
}

async function restoreReplacement(root, backup) {
  await safePath(root);
  if (await stat(root))
    throw new Error("A file or directory occupies the replacement target.");
  const original = join(backup, replacementOriginal);
  await rollback(original, false);
  await rename(original, root);
  await unlink(join(backup, replacementOwner));
  await rmdir(backup);
}

export async function recover(root, apply) {
  const backup = replacementBackup(root);
  await safePath(backup);
  if (!(await stat(backup))?.isDirectory()) return recoverNewInstall(root, apply);
  if (await stat(join(backup, replacementComplete)))
    throw new Error("No interrupted replacement. The previous generated project remains in its backup.");
  const ownerFile = join(backup, replacementOwner);
  await safePath(ownerFile);
  const owner = await readJson(ownerFile);
  if (owner.version !== 1 || !Number.isSafeInteger(owner.pid) || owner.pid < 1 || owner.target !== basename(root))
    throw new Error("Invalid replacement backup record.");
  if (stillRunning(owner.pid))
    throw new Error("The replacement installer process may still be running.");
  const original = join(backup, replacementOriginal);
  const paths = await rollback(original, false);
  if (await stat(root)) {
    if (!(await stat(join(root, progress))))
      throw new Error("No interrupted replacement. The previous generated project remains in its backup.");
    await recoverNewInstall(root, apply);
  }
  if (apply) await restoreReplacement(root, backup);
  return paths;
}

export async function replaceManaged(root, files) {
  const backup = replacementBackup(root);
  const original = join(backup, replacementOriginal);
  const owner = join(backup, replacementOwner);
  await safePath(backup);
  await rollback(root, false);
  await mkdir(backup, { mode: 0o700 });
  let moved = false;
  let recorded = false;
  try {
    await writeDurable(owner, json({ version: 1, pid: process.pid, target: basename(root) }), () => { recorded = true; });
    await rollback(root, false);
    await rename(root, original);
    moved = true;
    await install(root, files);
    await writeDurable(join(backup, replacementComplete), "", () => {});
    return original;
  } catch (installationError) {
    if (moved) {
      try { await restoreReplacement(root, backup); }
      catch (restoreError) {
        throw new Error("Managed installation failed and its previous files remain in the backup for recovery.",
          { cause: new AggregateError([installationError, restoreError]) });
      }
    } else {
      if (recorded) await unlink(owner);
      await rmdir(backup);
    }
    throw installationError;
  }
}

export async function rollback(root, apply) {
  await safePath(root);
  if (await stat(join(root, progress)))
    throw new Error("An interrupted installation requires --recover.");
  const observedDirs = new Set();
  const files = await fileTree(root, "", observedDirs);
  const contents = files.get(receipt);
  if (!contents) throw new Error("Missing installer receipt.");
  const expected = JSON.parse(contents.toString());
  files.delete(receipt);
  if (
    files.size !== Object.keys(expected).length ||
    [...files].some(
      ([name, data]) =>
        !Object.hasOwn(expected, name) || hash(data) !== expected[name],
    )
  ) {
    throw new Error(
      "Project changed after generation. Preserve or move your edits before rollback.",
    );
  }
  const dirs = expectedDirs(root, files.keys());
  if ([...observedDirs].some((directory) => !dirs.has(directory)))
    throw new Error("Unexpected directories prevent rollback.");
  if (apply) {
    const list = [...files.keys(), receipt];
    for (const name of list) {
      const bytes = await readFile(join(root, name));
      if (hash(bytes) !== hash(name === receipt ? contents : files.get(name)))
        throw new Error("Project changed during rollback.");
    }
    await clean(root, list, dirs);
  }
  return [...files.keys()];
}
