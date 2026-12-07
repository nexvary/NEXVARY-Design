import { createHash, createPublicKey, verify } from "node:crypto";

const versionPattern =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|[\d]*[a-z-][a-z\d-]*)(?:\.(?:0|[1-9]\d*|[\d]*[a-z-][a-z\d-]*))*))?(?:\+[a-z\d-]+(?:\.[a-z\d-]+)*)?$/i;
const channels = new Set(["stable", "beta", "development", "enterprise"]);

export function verifyRelease({
  manifest,
  signature,
  trustedKey,
  channel,
  compatibleMajor,
  archives,
}) {
  const key = createPublicKey(trustedKey);
  if (
    key.asymmetricKeyType !== "ed25519" ||
    !verify(null, manifest, key, signature)
  ) {
    throw new Error("Invalid release signature.");
  }
  const release = JSON.parse(manifest.toString("utf8"));
  const version =
    typeof release.version === "string" && versionPattern.exec(release.version);
  if (
    !version ||
    !channels.has(channel) ||
    channel !== release.channel ||
    Number(version[1]) !== compatibleMajor ||
    (channel === "stable" ? version[4] : !version[4])
  )
    throw new Error("Release channel or version is incompatible.");
  if (
    !/^[a-f0-9]{40}$/.test(release.commit) ||
    !Array.isArray(release.packages) ||
    !release.packages.length
  ) {
    throw new Error("Incomplete release manifest.");
  }
  if (archives.size !== release.packages.length)
    throw new Error("Release archive inventory mismatch.");
  const seen = new Set();
  for (const { archive, sha256 } of release.packages) {
    if (
      !/^[a-z\d][a-z\d.-]+\.tgz$/.test(archive) ||
      seen.has(archive) ||
      !archives.has(archive)
    ) {
      throw new Error("Invalid release archive inventory.");
    }
    const digest = createHash("sha256")
      .update(archives.get(archive))
      .digest("hex");
    if (digest !== sha256) throw new Error(`Checksum mismatch: ${archive}`);
    seen.add(archive);
  }
  return {
    version: release.version,
    channel,
    commit: release.commit,
    archives: [...seen],
  };
}
