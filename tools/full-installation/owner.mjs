import { createHash, randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { access, copyFile, mkdir, readFile, realpath, rmdir, stat, unlink } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as pause } from 'node:timers/promises';

const location = dirname(fileURLToPath(import.meta.url));
const windows = process.platform === 'win32';
const [command, ...arguments_] = process.argv.slice(2);
const { values } = parseArgs({ args: arguments_, options: {
  target: { type: 'string' }, template: { type: 'string' }, locale: { type: 'string' }, theme: { type: 'string' },
  modules: { type: 'string' }, 'no-open': { type: 'boolean' }, 'build-only': { type: 'boolean' }, yes: { type: 'boolean' },
} });
const allowedModules = ['authentication', 'charts', 'clock', 'diagnostics', 'updates'];
const appScripts = ['Start-NEXVARY-Design.cmd', 'Stop-NEXVARY-Design.cmd', 'start.sh', 'stop.sh', 'owner.mjs', 'serve.mjs'];
const atLeast = (major, minor) => {
  const [foundMajor, foundMinor] = process.versions.node.split('.').map(Number);
  return foundMajor > major || (foundMajor === major && foundMinor >= minor);
};
const has = async (path) => access(path).then(() => true, (error) => {
  if (error.code === 'ENOENT') return false;
  throw error;
});
function run(executable, args, cwd) {
  const result = spawnSync(executable, args, { cwd, stdio: 'inherit', shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${basename(executable)} failed with exit code ${result.status ?? result.signal}.`);
}
async function npm() {
  if (!windows) return (args, cwd) => run('npm', args, cwd);
  const where = spawnSync('where.exe', ['npm.cmd'], { encoding: 'utf8' });
  const candidates = [dirname(process.execPath), ...(where.stdout ?? '').trim().split(/\r?\n/).filter(Boolean).map(dirname)];
  for (const directory of candidates) {
    const script = join(directory, 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (await has(script)) return (args, cwd) => run(process.execPath, [script, ...args], cwd);
  }
  throw new Error('npm could not be located beside Node.js or npm.cmd. Install Node.js with its bundled npm.');
}
async function verifyBundle() {
  const lines = (await readFile(join(location, 'BUNDLE-SHA256SUMS'), 'utf8')).trim().split(/\r?\n/);
  const root = await realpath(location);
  const verified = new Set();
  for (const line of lines) {
    const match = /^([a-f0-9]{64})  ([a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*)$/.exec(line);
    if (!match || verified.has(match[2]) || match[2].split('/').some((part) => part === '..' || part === '.')) throw new Error('Invalid bundle checksum manifest.');
    const file = join(root, match[2]);
    if (await realpath(file) !== file || !(await stat(file)).isFile()) throw new Error(`Invalid bundle file: ${match[2]}`);
    const digest = createHash('sha256').update(await readFile(file)).digest('hex');
    if (digest !== match[1]) throw new Error(`Bundle SHA-256 mismatch: ${match[2]}`);
    verified.add(match[2]);
  }
  const manifest = JSON.parse(await readFile(join(root, 'candidate.json'), 'utf8'));
  if (!/^1\.0\.0-rc\.[1-9]\d*$/.test(manifest.version) || manifest.installer?.archive !== `nexvary-create-admin-${manifest.version}.tgz` ||
    !['candidate.json', 'SHA256SUMS', manifest.installer.archive, ...appScripts].every((entry) => verified.has(entry))) {
    throw new Error('The verified bundle lacks the candidate installer or supporting files.');
  }
  console.log(`Verified SHA-256 for ${verified.size} files in the ${manifest.version} bundle.`);
  return manifest;
}
async function chooseTarget() {
  if (values.target) return resolve(values.target);
  if (await has(join(location, 'dist', 'index.html'))) return location;
  const defaultPath = join(location, 'NEXVARY-Design');
  const preview = join(location, 'preview');
  if (command !== 'install' && !await has(defaultPath) && await has(join(preview, 'dist', 'index.html'))) return preview;
  if (values.yes || !process.stdin.isTTY) return defaultPath;
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try { return resolve((await prompt.question(`فولدر التطبيق / Application folder [${defaultPath}]: `)).trim() || defaultPath); }
  finally { prompt.close(); }
}
function openBrowser(url) {
  if (values['no-open']) return;
  const child = windows ? spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' })
    : spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log(url));
  child.unref();
}
async function desktopShortcut(target) {
  const source = join(target, 'Start-NEXVARY-Design.cmd');
  const code = `$desk=[Environment]::GetFolderPath('Desktop'); $path=Join-Path $desk 'NEXVARY Design.lnk'; if(Test-Path -LiteralPath $path){throw 'Shortcut already exists'}; $shortcut=(New-Object -ComObject WScript.Shell).CreateShortcut($path); $shortcut.TargetPath=$env:NX_SHORTCUT_TARGET; $shortcut.WorkingDirectory=[IO.Path]::GetDirectoryName($env:NX_SHORTCUT_TARGET); $shortcut.Save()`;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', code], {
    stdio: 'inherit', env: { ...process.env, NX_SHORTCUT_TARGET: source }, shell: false,
  });
  if (result.error || result.status !== 0) console.log('Desktop shortcut was not created. The installed Start script is available.');
}
async function install(target) {
  if (await has(target)) throw new Error('Destination already exists. Choose a new folder for a side-by-side upgrade; the earlier installation can still be started.');
  const manifest = await verifyBundle();
  const prompt = values.yes || !process.stdin.isTTY ? null : createInterface({ input: process.stdin, output: process.stdout });
  async function ask(question, fallback) { return (await prompt?.question(question))?.trim() || fallback; }
  let template, locale, theme, modules, shortcut;
  try {
    template = values.template ?? await ask('Full / Minimal / Custom [Full]: ', 'full');
    template = template.toLowerCase();
    if (template === 'minimal') template = 'essential';
    locale = values.locale ?? await ask('اللغة / Language ar or en [ar]: ', 'ar');
    theme = values.theme ?? await ask('المظهر / Theme signature, light, dark or system [signature]: ', 'signature');
    modules = values.modules ?? (template === 'custom' ? await ask(`Modules (${allowedModules.join(',')}) [none]: `, '') : undefined);
    if (!['full', 'essential', 'custom'].includes(template) || !['ar', 'en'].includes(locale) ||
      !['signature', 'light', 'dark', 'system', 'command'].includes(theme)) throw new Error('Invalid installation choice.');
    if (template !== 'custom' && modules !== undefined) throw new Error('Module selection belongs to the Custom profile.');
    if (modules && modules.split(',').some((module) => !allowedModules.includes(module))) throw new Error('Unknown module.');
    console.log(`Destination: ${target}\nProfile: ${template}\nSelected optional modules: ${template === 'full' ? allowedModules.join(', ') : modules || 'none'}\nSkipped optional modules: ${template === 'full' ? 'none' : allowedModules.filter((module) => !modules?.split(',').includes(module)).join(', ') || 'none'}`);
    if (prompt && !/^y(?:es)?$/i.test(await ask('Install in this new folder? [y/N]: ', 'n'))) return;
    shortcut = windows && prompt && /^y(?:es)?$/i.test(await ask('Create a desktop shortcut after build? [y/N]: ', 'n'));
  } finally { prompt?.close(); }
  const packageManager = await npm();
  const tooling = join(dirname(target), `.${basename(target)}.nexvary-tooling`);
  await mkdir(tooling);
  try {
    packageManager(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--no-save', join(location, manifest.installer.archive)], tooling);
    const cli = join(tooling, 'node_modules', '@nexvary', 'create-admin', 'cli.mjs');
    run(process.execPath, [cli, '--target', target, '--template', template, '--locale', locale, '--theme', theme,
      '--clock-zone', 'Africa/Cairo', '--artifacts', location, ...(modules ? ['--modules', modules] : []), '--apply'], location);
  } finally {
    // Only the exclusively created temporary tooling folder is cleaned up.
    const { rm } = await import('node:fs/promises');
    await rm(tooling, { recursive: true, force: true });
  }
  packageManager(['install', '--ignore-scripts', '--no-audit', '--no-fund'], target);
  packageManager(['run', 'build'], target);
  if (!(await stat(join(target, 'dist', 'index.html'))).isFile()) throw new Error('The build did not produce an application.');
  for (const file of appScripts) await copyFile(join(location, file), join(target, file));
  if (shortcut) await desktopShortcut(target);
  if (!values['build-only']) await start(target);
}
const runState = (target) => join(target, '.nexvary-preview.json');
async function state(target) {
  try { return JSON.parse(await readFile(runState(target), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error; }
}
const address = (record) => `http://127.0.0.1:${record.port}`;
async function signal(record, stop = false) {
  if (!Number.isInteger(record?.port) || record.port < 1 || record.port > 65535 || !/^[a-f0-9]{64}$/.test(record?.token ?? '')) return false;
  try {
    return (await fetch(address(record) + (stop ? '/__nx-stop' : '/__nx-status'), {
      method: stop ? 'POST' : 'GET', headers: { Authorization: `Bearer ${record.token}` },
      redirect: 'error', signal: AbortSignal.timeout(600),
    })).status === 204;
  } catch { return false; }
}
async function start(target) {
  await access(join(target, 'dist', 'index.html'));
  const lock = join(target, '.nexvary-starting');
  await mkdir(lock);
  try {
    const existing = await state(target);
    if (existing && !await signal(existing)) throw new Error('Existing preview is unreachable. Stop it using the installed Stop script before restarting.');
    if (existing) { console.log(address(existing)); openBrowser(address(existing)); return; }
    const token = randomBytes(32).toString('hex');
    const child = spawn(process.execPath, [join(target, 'serve.mjs'), runState(target), token], { cwd: target, detached: true, stdio: 'ignore' });
    let failed = false;
    child.once('error', () => { failed = true; });
    child.once('exit', () => { failed = true; });
    child.unref();
    for (let i = 0; i < 50 && !failed; i++) {
      const record = await state(target);
      if (record?.token === token && await signal(record)) { console.log(address(record)); openBrowser(address(record)); return; }
      await pause(120);
    }
    throw new Error('Could not start the loopback preview.');
  } finally { await rmdir(lock); }
}
async function stop(target) {
  const lock = join(target, '.nexvary-starting');
  await mkdir(lock);
  try {
    const record = await state(target);
    if (!record) { console.log('Preview is already stopped.'); return; }
    if (!await signal(record, true)) {
      if (!Number.isSafeInteger(record.pid) || record.pid < 1) throw new Error('Unexpected preview state.');
      try { process.kill(record.pid, 0); }
      catch (error) {
        if (error.code !== 'ESRCH') throw error;
        await unlink(runState(target));
        console.log('Cleared the stopped preview state.');
        return;
      }
      throw new Error('Cannot identify an authorized running preview. No process was killed.');
    }
    for (let i = 0; i < 50; i++) {
      if (!await state(target)) { console.log('Preview stopped.'); return; }
      await pause(120);
    }
    throw new Error('Preview did not stop in time.');
  } finally { await rmdir(lock); }
}

try {
  if (!atLeast(22, 12)) throw new Error('Node.js 22.12.0 or newer is required.');
  if (!['install', 'start', 'stop'].includes(command)) throw new Error('Choose install, start or stop.');
  const target = await chooseTarget();
  await { install, start, stop }[command](target);
} catch (error) {
  console.error(`NEXVARY Design: ${error.message}`);
  process.exitCode = 1;
}
