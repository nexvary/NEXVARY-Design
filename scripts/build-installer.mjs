import { buildFullProfile } from './build-full-profile.mjs';
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

const destination = "tools/create-admin/dist";
const examples = ["react-vite", "react-rest", "laravel-inertia"];
const workspaces = JSON.parse(
  await readFile("package.json", "utf8"),
).workspaces;
await rm(destination, { recursive: true, force: true });
await mkdir(destination);
const manifests = await Promise.all(
  workspaces.map(async (workspace) =>
    JSON.parse(await readFile(join(workspace, "package.json"), "utf8")),
  ),
);
await writeFile(join(destination, "packages.json"), JSON.stringify(manifests));
for (const example of examples) {
  const examplePath = join("examples", example);
  const files = execFileSync("git", ["ls-files", "-z", "--", examplePath], {
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);
  if (!files.length) throw new Error(`Missing tracked template for ${example}`);
  for (const input of files) {
    if (
      ["main.tsx", "package-contract.ts", "analytics.tsx"].includes(relative(examplePath, input))
    )
      continue;
    const output = join(destination, example, relative(examplePath, input));
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, await readFile(input));
  }
}
for (const [source, name] of [
  ["packages/identity/developer-about.tsx", "developer-about.tsx"],
  ["packages/identity/company.ts", "company.ts"],
  ["packages/admin/updates/center.tsx", "update-center.tsx"],
  ["packages/admin/updates/http.ts", "update-client.ts"],
  ["packages/security-diagnostics/diagnostics.tsx", "diagnostics.tsx"],
  ["packages/security-diagnostics/catalog.json", "catalog.json"],
  ["public/brand/nexvary-corporate-seal.webp", "nexvary-corporate-seal.webp"],
  ["public/licenses/NEXVARY-BRAND.txt", "NEXVARY-BRAND.txt"],
]) {
  const bytes = await readFile(source);
  const content =
    name === "update-client.ts"
      ? bytes.toString().replace("./center", "./update-center")
      : name.endsWith(".tsx")
        ? bytes
            .toString()
            .replace("../ui/primitives", "@nexvary/ui")
            .replace("../ui/index", "@nexvary/ui")
        : bytes;
  await writeFile(join(destination, name), content);
}

await buildFullProfile(join(destination, "full"));
