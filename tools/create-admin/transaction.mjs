import { mkdir, open, readFile, rmdir, unlink } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileTree, hash, json, safePath } from "./project.mjs";

const receipt = ".nexvary-install.json";

async function clean(root, written, dirs) {
  for (const name of [...written].reverse()) await unlink(join(root, name));
  for (const directory of [...dirs].reverse()) await rmdir(directory);
}

export async function install(root, files) {
  if (files.has(receipt)) throw new Error("Reserved installer receipt path.");
  for (const name of files.keys()) {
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
  }
  await safePath(root);
  await mkdir(root, { mode: 0o700 });
  const dirs = new Set([root]);
  const written = [];
  async function ensure(path) {
    if (dirs.has(path)) return;
    await ensure(dirname(path));
    await mkdir(path);
    dirs.add(path);
  }

  try {
    for (const [name, data] of [
      ...files,
      [
        receipt,
        json(
          Object.fromEntries(
            Array.from(files, ([name, data]) => [name, hash(data)]),
          ),
        ),
      ],
    ]) {
      const path = join(root, name);
      await ensure(dirname(path));
      const output = await open(path, "wx");
      written.push(name);
      try {
        await output.writeFile(data);
      } finally {
        await output.close();
      }
    }
  } catch (error) {
    await clean(root, written, dirs);
    throw error;
  }
}

export async function rollback(root, apply) {
  await safePath(root);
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
  const dirs = new Set([root]);
  for (const name of files.keys()) {
    for (
      let cursor = dirname(join(root, name));
      !dirs.has(cursor);
      cursor = dirname(cursor)
    )
      dirs.add(cursor);
  }
  if ([...observedDirs].some((directory) => !dirs.has(directory)))
    throw new Error("Unexpected directories prevent rollback.");
  if (apply) {
    const ordered = [...dirs].sort(
      (a, b) => a.split(sep).length - b.split(sep).length,
    );
    const list = [...files.keys(), receipt];
    for (const name of list) {
      const path = join(root, name);
      const bytes = await readFile(path);
      if (hash(bytes) !== hash(name === receipt ? contents : files.get(name)))
        throw new Error("Project changed during rollback.");
    }
    await clean(root, list, ordered);
  }
  return [...files.keys()];
}
