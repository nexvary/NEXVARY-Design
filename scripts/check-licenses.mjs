import { readFile } from "node:fs/promises";

const tree = JSON.parse(await readFile("package-lock.json", "utf8")).packages;
const missing = Object.entries(tree).filter(
  ([path, item]) =>
    path.startsWith("node_modules/") &&
    !item.link &&
    (!item.license || item.license === "UNLICENSED"),
);
for (const [path, item] of missing)
  process.stderr.write(
    `Missing distributable license metadata: ${path}@${item.version}\n`,
  );
for (const name of [
  "LICENSE-REDIRECT-ICONS.txt",
  "FONT-AWESOME-BRANDS.txt",
  "kufi-OFL.txt",
  "NEXVARY-BRAND.txt",
]) {
  const source = await readFile(`public/licenses/${name}`, "utf8");
  const packaged = await readFile(`dist/licenses/${name}`, "utf8");
  if (source !== packaged) throw new Error(`Notice mismatch: ${name}`);
}
const notice = await readFile("dist/licenses/bundled-javascript.md", "utf8");
if (!notice.includes("MIT"))
  throw new Error("Bundled JavaScript notices are missing");

process.stdout.write(
  `Checked ${Object.keys(tree).length} lockfile entries and production notices.\n`,
);
if (missing.length) process.exitCode = 1;
