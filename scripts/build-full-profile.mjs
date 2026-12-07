import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const packageRoots = new Set(['admin', 'auth-ui', 'charts', 'i18n', 'tables', 'tokens', 'ui']);
const stylesheet = {
  'admin/brand.css': '@nexvary/admin/brand.css',
  'admin/templates/styles.css': '@nexvary/admin/templates.css',
  'ui/components.css': '@nexvary/ui/styles.css',
};

function compiledImports(source) {
  return source.replace(/(\.{2}\/)+packages\/([a-z0-9-]+)\/(\w[\w/.-]*)/g, (original, _prefix, pkg, path) => {
    if (!packageRoots.has(pkg)) return original;
    if (path.endsWith('.css')) return stylesheet[`${pkg}/${path}`] ?? `@nexvary/${pkg}/${path}`;
    return `@nexvary/${pkg}`;
  }).replace('domains as operationalTemplates', 'templateOperations as operationalTemplates')
    .replace("from '../ui/primitives'", "from '@nexvary/ui'");
}

export async function buildFullProfile(destination) {
  let installationEntryConfigured = false;
  for (const directory of ['apps/admin-showcase/src', 'apps/documentation/src', 'packages/identity', 'packages/security-diagnostics']) {
    await mkdir(join(destination, directory), { recursive: true });
    for (const file of await readdir(directory, { withFileTypes: true })) {
      if (!file.isFile() || !/\.(?:tsx?|css|json)$/.test(file.name)) continue;
      if (directory.endsWith('security-diagnostics') && !['diagnostics.tsx', 'catalog.json'].includes(file.name)) continue;
      const path = join(directory, file.name);
      let contents = compiledImports(await readFile(path, 'utf8'));
      if (directory === 'apps/admin-showcase/src' && file.name === 'main.tsx') {
        if (!contents.includes('applyAppearance(readAppearance());')) {
          throw new Error('The Full profile entry point has no appearance initialization.');
        }
        contents = "import { settings } from '../../../settings';\nimport { configureInstallation } from './installation';\n" +
          contents.replace('applyAppearance(readAppearance());', 'configureInstallation(settings);\napplyAppearance(readAppearance());');
        installationEntryConfigured = true;
      }
      await writeFile(join(destination, path), contents);
    }
  }
  if (!installationEntryConfigured) throw new Error('The Full profile entry point is missing.');
  await cp('packages/icons/assets/redirects', join(destination, 'packages/icons/assets/redirects'), { recursive: true });
  await cp('public', join(destination, 'public'), { recursive: true });
  await cp('index.html', join(destination, 'index.html'));
  await cp('vite.config.ts', join(destination, 'vite.config.ts'));
  const manifest = JSON.parse(await readFile('examples/react-vite/package.json', 'utf8'));
  const root = JSON.parse(await readFile('package.json', 'utf8'));
  manifest.version = root.version;
  manifest.engines = root.engines;
  manifest.dependencies['react-day-picker'] = root.dependencies['react-day-picker'];
  manifest.scripts.dev = 'vite --host 127.0.0.1 --strictPort';
  manifest.scripts.preview = 'vite preview --host 127.0.0.1 --strictPort';
  await writeFile(join(destination, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  const config = JSON.parse(await readFile('examples/react-vite/tsconfig.json', 'utf8'));
  config.include = ['apps', 'packages', 'settings.ts'];
  config.compilerOptions.resolveJsonModule = true;
  await writeFile(join(destination, 'tsconfig.json'), JSON.stringify(config, null, 2) + '\n');
}
