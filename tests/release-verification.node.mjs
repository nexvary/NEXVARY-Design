import { createHash, generateKeyPairSync, sign } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { verifyRelease } from "../tools/release-verification.mjs";

const keys = generateKeyPairSync("ed25519");
const trustedKey = keys.publicKey.export({ type: "spki", format: "pem" });
const archive = "nexvary-admin-1.2.3.tgz";
const bytes = Buffer.from("synthetic artifact");
const packages = [
  { archive, sha256: createHash("sha256").update(bytes).digest("hex") },
];
const commit = "c".repeat(40);
const values = { version: "1.2.3", channel: "stable", commit, packages };

function fixture(overrides = {}) {
  const manifest = Buffer.from(JSON.stringify({ ...values, ...overrides }));
  return {
    manifest,
    signature: sign(null, manifest, keys.privateKey),
    trustedKey,
    compatibleMajor: 1,
    channel: "stable",
    archives: new Map([[archive, bytes]]),
  };
}

test("proposes an authenticated candidate for an explicitly selected consumer channel", () => {
  assert.deepEqual(verifyRelease(fixture()), {
    version: "1.2.3",
    channel: "stable",
    commit,
    archives: [archive],
  });
  assert.equal(
    verifyRelease({
      ...fixture({ version: "1.2.3-beta.1", channel: "beta" }),
      channel: "beta",
    }).channel,
    "beta",
  );
});

test("rejects incompatible versions, prereleases in stable and malformed semantic versions", () => {
  for (const version of [
    "2.0.0",
    "1.2.3-beta.2",
    "1.2.3-0.04",
    "1.02.3",
    "unreleased",
  ]) {
    assert.throws(() => verifyRelease(fixture({ version })), /incompatible/);
  }
  assert.throws(
    () => verifyRelease(fixture({ channel: "beta" })),
    /incompatible/,
  );
});

test("rejects invalid signatures, modified bytes and duplicate or missing artifacts", () => {
  assert.throws(
    () => verifyRelease({ ...fixture(), signature: Buffer.alloc(64) }),
    /signature/,
  );
  assert.throws(
    () =>
      verifyRelease({
        ...fixture(),
        archives: new Map([[archive, Buffer.from("modified")]]),
      }),
    /Checksum mismatch/,
  );
  assert.throws(
    () => verifyRelease({ ...fixture(), archives: new Map() }),
    /inventory/,
  );
  const duplication = fixture({ packages: [...packages, ...packages] });
  duplication.archives.set("unused.tgz", bytes);
  assert.throws(() => verifyRelease(duplication), /inventory/);
});
