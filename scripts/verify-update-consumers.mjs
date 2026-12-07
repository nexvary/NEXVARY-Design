import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createConsumerUpdateStore } from "../tools/consumer-update.mjs";

const root = await mkdtemp(join(tmpdir(), "nx-update-consumers-"));
const keys = generateKeyPairSync("ed25519");
const trustedKey = keys.publicKey.export({ type: "spki", format: "pem" });
const source = resolve("packages/i18n");

async function candidate(version, unhealthy = false) {
  const staging = join(root, "pack-" + version);
  await mkdir(staging);
  await cp(join(source, "dist"), join(staging, "dist"), { recursive: true });
  const config = JSON.parse(
    await readFile(join(source, "package.json"), "utf8"),
  );
  config.version = version;
  await writeFile(join(staging, "package.json"), JSON.stringify(config));
  if (unhealthy)
    await writeFile(
      join(staging, "dist/index.js"),
      'throw new Error("Fixture consumer verification failure");\n',
    );
  const [payload] = JSON.parse(
    execFileSync("npm", ["pack", "--json"], { encoding: "utf8", cwd: staging }),
  );
  const archive = payload.filename;
  const bytes = await readFile(join(staging, archive));
  const manifest = Buffer.from(
    JSON.stringify({
      version,
      channel: "stable",
      commit: execFileSync("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
      }).trim(),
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
}

const consumers = [
  [
    "metrics",
    "import { numberFormat } from '@nexvary/i18n'; console.log(numberFormat('ar').format(52));",
    "٥٢",
  ],
  [
    "activity",
    "import { normalizeSearch } from '@nexvary/i18n'; console.log(normalizeSearch('تَقْرِير', 'ar'));",
    "تقرير",
  ],
];

try {
  const first = await candidate("0.0.0");
  const second = await candidate("0.0.1");
  const broken = await candidate("0.0.2", true);
  for (const [name, application, text] of consumers) {
    const directory = join(root, name);
    await mkdir(directory);
    const store = await createConsumerUpdateStore({
      directory,
      trustedKey,
      channel: "stable",
      compatibleMajor: 0,
    });

    async function smoke({ directory: slot, release }) {
      const app = await mkdtemp(join(root, name + "-app-"));
      try {
        await writeFile(
          join(app, "package.json"),
          JSON.stringify({ name, private: true, type: "module" }),
        );
        await writeFile(join(app, "index.mjs"), application);
        execFileSync(
          "npm",
          [
            "install",
            "--offline",
            "--ignore-scripts",
            "--no-audit",
            "--no-fund",
            join(slot, release.archives[0]),
          ],
          { cwd: app, stdio: "pipe" },
        );
        const manifest = JSON.parse(
          await readFile(
            join(app, "node_modules/@nexvary/i18n/package.json"),
            "utf8",
          ),
        );
        assert.equal(manifest.version, release.version);
        assert.equal(
          execFileSync(process.execPath, ["index.mjs"], {
            cwd: app,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "pipe"],
          }).trim(),
          text,
        );
        const stateFile = join(slot, "consumer-state.json");
        let state;
        try {
          state = JSON.parse(await readFile(stateFile, "utf8"));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
          const active = await store.current();
          if (active) {
            const previous = JSON.parse(
              await readFile(
                join(active.directory, "consumer-state.json"),
                "utf8",
              ),
            );
            assert.equal(previous.schema, 1);
            state = { schema: 2, record: { name: previous.name } };
          } else {
            state = { schema: 1, name };
          }
          await writeFile(stateFile, JSON.stringify(state), { flag: "wx" });
        }
        assert.equal(state.schema, release.version === "0.0.0" ? 1 : 2);
        assert.equal(state.schema === 1 ? state.name : state.record.name, name);
      } finally {
        await rm(app, { recursive: true, force: true });
      }
    }

    await store.apply(true, first, smoke);
    assert.equal((await store.preview(second)).eligible, true);
    await store.apply(true, second, smoke);
    assert.equal((await store.current()).release.version, "0.0.1");
    await assert.rejects(store.apply(true, broken, smoke), /Command failed/);
    assert.equal((await store.current()).release.version, "0.0.1");
    assert.equal((await store.rollback(true, smoke)).release.version, "0.0.0");
    process.stdout.write(
      `${name} installed, upgraded, rejected a failing release and rolled back its installed package.\n`,
    );
  }
} finally {
  await rm(root, { recursive: true, force: true });
}
