import {
  mkdir,
  mkdtemp,
  open,
  readFile,
  rename,
  rm,
  rmdir,
  unlink,
} from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { safePath, stat } from "./create-admin/project.mjs";
import { verifyRelease } from "./release-verification.mjs";

const slotPattern = /^release-[a-z\d]{6}$/i;
const maxArchive = 32 * 1024 * 1024;

function compareVersions(a, b) {
  const split = (version) => {
    const [withoutBuild] = version.split("+");
    const boundary = withoutBuild.indexOf("-");
    const numeric = (
      boundary < 0 ? withoutBuild : withoutBuild.slice(0, boundary)
    )
      .split(".")
      .map(BigInt);
    return [
      numeric,
      boundary < 0 ? [] : withoutBuild.slice(boundary + 1).split("."),
    ];
  };
  const [left, earlyLeft] = split(a);
  const [right, earlyRight] = split(b);
  for (const [index, value] of left.entries()) {
    if (value !== right[index]) return value > right[index] ? 1 : -1;
  }
  if (!earlyLeft.length || !earlyRight.length)
    return Number(!earlyLeft.length) - Number(!earlyRight.length);
  for (const [index, first] of earlyLeft.entries()) {
    const second = earlyRight[index];
    if (second === undefined) return 1;
    if (first === second) continue;
    const aNumeric = /^\d+$/.test(first);
    const bNumeric = /^\d+$/.test(second);
    if (aNumeric && bNumeric) return BigInt(first) > BigInt(second) ? 1 : -1;
    if (aNumeric !== bNumeric) return aNumeric ? -1 : 1;
    return first > second ? 1 : -1;
  }
  return earlyLeft.length - earlyRight.length;
}

async function durableWrite(path, bytes) {
  const output = await open(path, "wx", 0o600);
  try {
    await output.writeFile(bytes);
    await output.sync();
  } finally {
    await output.close();
  }
}

async function boundedRead(path, max = maxArchive) {
  await safePath(path);
  const info = await stat(path);
  if (!info?.isFile() || info.size > max)
    throw new Error("Release store file is unavailable.");
  const contents = await readFile(path);
  if (contents.length > max)
    throw new Error("Release store file exceeded its size limit.");
  return contents;
}

export async function createConsumerUpdateStore({
  directory,
  trustedKey,
  channel,
  compatibleMajor,
}) {
  const root = resolve(directory);
  await safePath(root);
  if (!(await stat(root))?.isDirectory())
    throw new Error("Release store must be an existing dedicated directory.");
  const active = join(root, "active.json");
  const lock = join(root, ".applying");
  const policy = { trustedKey, channel, compatibleMajor };

  function checked(input) {
    if (
      !Buffer.isBuffer(input.manifest) ||
      input.manifest.length > 65_536 ||
      !Buffer.isBuffer(input.signature) ||
      input.signature.length !== 64 ||
      !(input.archives instanceof Map) ||
      input.archives.size > 24 ||
      [...input.archives.values()].some(
        (bytes) => !Buffer.isBuffer(bytes) || bytes.length > maxArchive,
      )
    ) {
      throw new Error("Release inputs exceeded format or size limits.");
    }
    return verifyRelease({ ...input, ...policy });
  }

  function slotPath(id) {
    if (!slotPattern.test(id)) throw new Error("Invalid release slot.");
    return join(root, id);
  }

  async function state() {
    if (!(await stat(active))) return {};
    const record = JSON.parse(await boundedRead(active, 4096));
    slotPath(record.current);
    if (record.previous) slotPath(record.previous);
    return record;
  }

  async function saved(id) {
    const slot = slotPath(id);
    const manifest = await boundedRead(join(slot, "release.json"), 65_536);
    const signature = await boundedRead(join(slot, "release.sig"), 64);
    const contents = JSON.parse(manifest.toString("utf8"));
    const names = Array.isArray(contents.packages)
      ? contents.packages.map(({ archive }) => archive)
      : [];
    if (
      names.length < 1 ||
      names.length > 24 ||
      names.some((name) => !/^[a-z\d][a-z\d.-]+\.tgz$/.test(name))
    ) {
      throw new Error("Invalid release archive inventory.");
    }
    const archives = new Map();
    for (const name of names)
      archives.set(name, await boundedRead(join(slot, name)));
    return {
      directory: slot,
      release: checked({ manifest, signature, archives }),
    };
  }

  async function transaction(authorized, operation) {
    if (authorized !== true)
      throw new Error("Consumer owner approval is required.");
    await mkdir(lock);
    try {
      return await operation();
    } finally {
      await rmdir(lock);
    }
  }

  async function activate(current, previous) {
    const next = join(root, ".active-" + randomUUID() + ".json");
    try {
      await durableWrite(next, JSON.stringify({ current, previous }) + "\n");
      await rename(next, active);
    } catch (error) {
      await unlink(next).catch((failure) => {
        if (failure.code !== "ENOENT") throw failure;
      });
      throw error;
    }
  }

  async function eligible(input) {
    const release = checked(input);
    const pointer = await state();
    const installed = pointer.current
      ? (await saved(pointer.current)).release.version
      : undefined;
    return {
      release,
      installed,
      eligible:
        installed === undefined ||
        compareVersions(release.version, installed) > 0,
    };
  }

  return Object.freeze({
    async current() {
      const pointer = await state();
      return pointer.current ? saved(pointer.current) : undefined;
    },
    async preview(input) {
      return eligible(input);
    },
    async discover(inputs) {
      if (!Array.isArray(inputs) || inputs.length > 24)
        throw new Error("Invalid release feed.");
      const candidates = [];
      for (const input of inputs) {
        try {
          const candidate = await eligible(input);
          if (candidate.eligible) candidates.push(candidate);
        } catch {
          // An invalid candidate never becomes available in the consumer channel.
        }
      }
      candidates.sort((first, second) =>
        compareVersions(second.release.version, first.release.version),
      );
      return candidates[0];
    },
    apply(authorized, input, verifyConsumer) {
      if (typeof verifyConsumer !== "function")
        throw new Error("A consumer verification step is required.");
      return transaction(authorized, async () => {
        const candidate = await eligible(input);
        if (!candidate.eligible)
          throw new Error("Release is not a newer compatible version.");
        const prior = await state();
        const slot = await mkdtemp(join(root, "release-"));
        try {
          await durableWrite(join(slot, "release.json"), input.manifest);
          await durableWrite(join(slot, "release.sig"), input.signature);
          for (const name of candidate.release.archives)
            await durableWrite(join(slot, name), input.archives.get(name));
          const copied = await saved(basename(slot));
          await verifyConsumer(copied);
          await saved(basename(slot));
          await activate(basename(slot), prior.current);
          return copied;
        } catch (error) {
          await rm(slot, { recursive: true, force: true });
          throw error;
        }
      });
    },
    rollback(authorized, verifyConsumer) {
      if (typeof verifyConsumer !== "function")
        throw new Error("A consumer verification step is required.");
      return transaction(authorized, async () => {
        const pointer = await state();
        if (!pointer.previous) throw new Error("No retained previous release.");
        const prior = await saved(pointer.previous);
        await verifyConsumer(prior);
        await saved(pointer.previous);
        await activate(pointer.previous, pointer.current);
        return prior;
      });
    },
  });
}
