import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createConsumerUpdateStore } from "../tools/consumer-update.mjs";

const keys = generateKeyPairSync("ed25519");
const trustedKey = keys.publicKey.export({ type: "spki", format: "pem" });
const candidate = (version, channel = "stable") => {
  const archive = `nexvary-fixture-${version}.tgz`;
  const bytes = Buffer.from(`signed bytes for ${version}`);
  const manifest = Buffer.from(
    JSON.stringify({
      version,
      channel,
      commit: "b".repeat(40),
      packages: [
        { archive, sha256: createHash("sha256").update(bytes).digest("hex") },
      ],
    }),
  );
  return {
    manifest,
    signature: sign(null, manifest, keys.privateKey),
    archives: new Map([[archive, bytes]]),
  };
};

test("signed update discovery, activation, failed candidate cleanup and authorized rollback preserve the active version", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "nx-update-store-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = await createConsumerUpdateStore({
    directory,
    trustedKey,
    channel: "stable",
    compatibleMajor: 1,
  });
  const v1 = candidate("1.1.0");
  const v2 = candidate("1.2.0");
  const v3 = candidate("1.3.0");
  const versions = [];
  const health = ({ release }) => {
    versions.push(release.version);
  };
  await assert.rejects(store.apply(false, v1, health), /approval/);
  assert.deepEqual(await readdir(directory), []);
  assert.equal(
    (
      await store.discover([
        v1,
        v2,
        candidate("2.0.0"),
        candidate("1.4.0-beta.1", "beta"),
      ])
    ).release.version,
    "1.2.0",
  );
  assert.equal((await store.apply(true, v1, health)).release.version, "1.1.0");
  const changed = {
    ...v2,
    archives: new Map([["nexvary-fixture-1.2.0.tgz", Buffer.from("changed")]]),
  };
  await assert.rejects(store.apply(true, changed, health), /Checksum mismatch/);
  await assert.rejects(
    store.apply(true, { ...v2, signature: Buffer.alloc(64) }, health),
    /signature/,
  );
  await assert.rejects(
    store.apply(true, v3, () => {
      throw new Error("fixture health check");
    }),
    /fixture health/,
  );
  assert.equal((await store.current()).release.version, "1.1.0");
  await store.apply(true, v2, health);
  await assert.rejects(
    store.apply(true, v1, health),
    /newer compatible version/,
  );
  assert.equal((await store.rollback(true, health)).release.version, "1.1.0");
  assert.deepEqual(versions, ["1.1.0", "1.2.0", "1.1.0"]);
});

test("tampering with a retained slot refuses rollback without changing the active release", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "nx-update-tampering-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = await createConsumerUpdateStore({
    directory,
    trustedKey,
    channel: "stable",
    compatibleMajor: 1,
  });
  const previous = await store.apply(true, candidate("1.2.0"), () => {});
  await store.apply(true, candidate("1.2.1"), () => {});
  await writeFile(
    join(previous.directory, "nexvary-fixture-1.2.0.tgz"),
    "changed fixture",
  );
  await assert.rejects(
    store.rollback(true, () => {}),
    /Checksum mismatch/,
  );
  assert.equal((await store.current()).release.version, "1.2.1");
});
