import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite';

const root = JSON.parse(await readFile('package.json', 'utf8'));
const declarations = await mkdtemp(join(tmpdir(), 'nexvary-types-'));

try {
  execFileSync(process.execPath, [
    'node_modules/typescript/bin/tsc', '-p', 'tsconfig.packages.json', '--outDir', declarations,
  ], { stdio: 'inherit' });

  for (const workspace of root.workspaces) {
    const path = resolve(workspace);
    const manifest = JSON.parse(await readFile(join(path, 'package.json'), 'utf8'));
    const external = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies });
    const out = join(path, 'dist');
    await build({
      configFile: false, logLevel: 'error',
      build: {
        outDir: out, emptyOutDir: true, minify: false, copyPublicDir: false,
        lib: { entry: join(path, 'index.ts'), formats: ['es'], fileName: () => 'index.js' },
        rolldownOptions: { external: (id) => external.some((dependency) => id === dependency || id.startsWith(`${dependency}/`)) },
      },
    });
    await cp(join(declarations, workspace.slice('packages/'.length)), join(out, 'types'), { recursive: true });
    if (workspace === 'packages/tokens') {
      await copyFile(join(path, 'theme.css'), join(out, 'theme.css'));
      await cp(join(path, 'fonts'), join(out, 'fonts'), { recursive: true });
      await mkdir(join(out, 'licenses'), { recursive: true });
      await copyFile('public/licenses/kufi-OFL.txt', join(out, 'licenses/kufi-OFL.txt'));
    }
    if (workspace === 'packages/icons') {
      await cp(join(path, 'assets'), join(out, 'assets'), { recursive: true });
      const vectorDirectory = join(out, 'assets', 'icons');
      await mkdir(vectorDirectory, { recursive: true });
      const { Icon, iconNames } = await import(pathToFileURL(join(out, 'index.js')).href);
      await Promise.all(iconNames.map((name) => writeFile(join(vectorDirectory, `${name}.svg`),
        renderToStaticMarkup(createElement(Icon, { name, size: 24 })) + '\n')));
      await mkdir(join(out, 'licenses'), { recursive: true });
      await copyFile('public/licenses/LICENSE-REDIRECT-ICONS.txt', join(out, 'licenses/LICENSE-REDIRECT-ICONS.txt'));
      await copyFile('public/licenses/FONT-AWESOME-BRANDS.txt', join(out, 'licenses/FONT-AWESOME-BRANDS.txt'));
    }
    if (workspace === 'packages/charts' || workspace === 'packages/tables') await copyFile(join(path, 'styles.css'), join(out, 'styles.css'));
    if (workspace === 'packages/ui') await copyFile(join(path, 'components.css'), join(out, 'styles.css'));
    if (workspace === 'packages/admin') {
      await copyFile(join(path, 'templates', 'styles.css'), join(out, 'templates.css'));
      for (const name of ['styles.css', 'brand.css']) await copyFile(join(path, name), join(out, name));
      await cp(join(path, 'brand'), join(out, 'brand'), { recursive: true });
      await copyFile('public/licenses/NEXVARY-BRAND.txt', join(out, 'brand', 'NOTICE.txt'));
    }
    process.stdout.write(`Built ${manifest.name}\n`);
  }
} finally {
  await rm(declarations, { recursive: true, force: true });
}
