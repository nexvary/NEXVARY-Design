import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";

const artifacts = resolve(process.argv[2] ?? "package-artifacts");
const root = await mkdtemp(join(tmpdir(), "nexvary-installer-consumers-"));
const exec = (path, args, cwd = process.cwd()) =>
  execFileSync(path, args, { cwd, stdio: "inherit" });

async function verifyBrowser(browser, backend, directory, locale) {
  const dist = join(directory, "dist");
  const types = {
    ".css": "text/css",
    ".js": "text/javascript",
    ".html": "text/html",
    ".webp": "image/webp",
    ".json": "application/json",
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const pathname = url.pathname;
    if (
      pathname === "/fixture-release" &&
      url.searchParams.get("channel") === "stable"
    ) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          channel: "stable",
          installed: "0.0.0",
          available: "0.0.1",
        }),
      );
      return;
    }
    const file = resolve(
      dist,
      pathname === "/" ? "index.html" : pathname.slice(1),
    );
    try {
      if (!file.startsWith(dist + sep))
        throw new Error("Outside sample directory.");
      res.setHeader(
        "Content-Type",
        types[extname(file)] ?? "application/octet-stream",
      );
      res.end(await readFile(file));
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const page = await browser.newPage();
  try {
    await page.goto("http://127.0.0.1:" + server.address().port);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator(".admin-workspace")).toHaveCSS(
      "background-image",
      /day-background/,
    );
    const navigation = page.getByRole("navigation").filter({ visible: true });
    await expect(navigation.locator('svg[data-icon="shield"] linearGradient')).toHaveCount(2);
    await expect(navigation.locator('svg[data-icon="clock"]')).toBeVisible();
    if (locale === "en") {
      await expect(page.getByRole("heading", { name: "Workspace", exact: true })).toBeVisible();
      return;
    }
    await expect(
      page.getByRole("heading", { name: "مساحة العمل", exact: true }),
    ).toBeVisible();
    if (backend === "react-rest")
      await expect(page.getByRole("status")).toContainText(/٢٤|24/);
    await page.getByRole("link", { name: "عن المطور", exact: true }).click();
    const seal = page.getByRole("img", { name: "ختم شركة NEXVARY" });
    await expect(seal).toBeVisible();
    await expect.poll(() => seal.evaluate((img) => img.naturalWidth)).toBe(512);
    await page
      .getByRole("link", { name: "التشخيص الأمني", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "التشخيص الأمني", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "مركز التحديثات", exact: true })
      .click();
    await page
      .getByRole("button", { name: "تحقق من التحديثات", exact: true })
      .click();
    await expect(page.getByText("0.0.1", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "ثبّت", exact: true }),
    ).toBeDisabled();
  } finally {
    await page.close();
    await new Promise((done) => server.close(done));
  }
}

try {
  const { version } = JSON.parse(
    await readFile("tools/create-admin/package.json", "utf8"),
  );
  const archive = `nexvary-create-admin-${version}.tgz`;
  const consumer = join(root, "bin");
  await mkdir(consumer);
  const packedCandidate = join(artifacts, archive);
  try {
    await copyFile(packedCandidate, join(consumer, archive));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    exec("npm", [
      "pack",
      "--pack-destination",
      consumer,
      "./tools/create-admin",
    ]);
  }
  exec(
    "npm",
    ["install", "--ignore-scripts", "--no-fund", "--no-audit", "./" + archive],
    consumer,
  );
  const installer = join(consumer, "node_modules/.bin/create-admin");
  const browser = await chromium.launch({
    executablePath: process.env.NX_CHROMIUM_PATH,
  });
  try {
    for (const [backend, locale] of [["react-vite", "ar"], ["react-rest", "ar"], ["laravel-inertia", "ar"], ["react-vite", "en"]]) {
      const target = join(root, `${backend}-${locale}`);
      exec(process.execPath, [
        installer,
        "--target",
        target,
        "--backend",
        backend,
        "--locale",
        locale,
        "--theme",
        "system",
        "--template",
        "operations",
        "--clock-zone",
        "Africa/Cairo",
        "--clock-format",
        "h12",
        "--auth-path",
        "/api/account/session",
        "--update-path",
        "/fixture-release",
        "--modules",
        "authentication,charts,clock,diagnostics,updates",
        "--artifacts",
        artifacts,
        "--apply",
      ]);
      exec(
        "npm",
        ["install", "--ignore-scripts", "--no-audit", "--no-fund"],
        target,
      );
      exec("npm", ["run", "build"], target);
      const hostFile = join(target, "package.json");
      const hostManifest = await readFile(hostFile);
      exec(process.execPath, [
        installer,
        "--target",
        target,
        "--mode",
        "integrate",
        "--backend",
        backend,
        "--artifacts",
        artifacts,
        "--apply",
      ]);
      const sidecar = join(target, "nexvary-admin");
      await stat(join(sidecar, "main.tsx"));
      if (backend === "react-rest") {
        const originalEntry = await readFile(join(sidecar, "main.tsx"));
        exec(process.execPath, [
          installer,
          "--target",
          target,
          "--mode",
          "integrate",
          "--backend",
          backend,
          "--name",
          "Replacement fixture",
          "--artifacts",
          artifacts,
          "--replace-managed",
          "--apply",
        ]);
        const backup = join(target, ".nexvary-admin.nexvary-backup", "previous");
        assert.deepEqual(await readFile(join(backup, "main.tsx")), originalEntry);
        assert.deepEqual(await readFile(hostFile), hostManifest);
      }
      exec(process.execPath, [
        installer,
        "--target",
        sidecar,
        "--rollback",
        "--apply",
      ]);
      await assert.rejects(stat(sidecar), { code: "ENOENT" });
      assert.deepEqual(await readFile(hostFile), hostManifest);
      if (backend === "laravel-inertia") {
        await stat(join(target, "public/build/app.js"));
        await stat(join(target, "public/build/app.css"));
      } else {
        await verifyBrowser(browser, backend, target, locale);
      }
    }
  } finally {
    await browser.close();
  }
  process.stdout.write(
    "The packed installer generated four buildable applications. Chromium validated the English and Arabic roots, navigation icons and Arabic React and REST flows. Integrations rolled back with unchanged host manifests.\n",
  );
} finally {
  await rm(root, { recursive: true, force: true });
}
