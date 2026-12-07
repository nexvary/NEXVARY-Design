import { createServer } from 'node:http';
import { realpath, readFile, unlink, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { timingSafeEqual } from 'node:crypto';

const [statePath, token] = process.argv.slice(2);
const service = statePath === '--service';
const port = service ? Number(token) : 0;
if (service ? !Number.isInteger(port) || port < 1024 || port > 65535 : !statePath || !/^[a-f0-9]{64}$/.test(token ?? '')) {
  throw new Error('Use the supplied start script or a valid service port.');
}
const dist = await realpath(resolve('dist'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.md': 'text/plain' };
const secret = Buffer.from(`Bearer ${token}`);
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const port = server.address().port;
  if (req.headers.host !== `127.0.0.1:${port}`) { res.writeHead(403).end(); return; }
  let url;
  try { url = new URL(req.url, `http://127.0.0.1:${port}`); }
  catch { res.writeHead(400).end(); return; }
  if (url.pathname === '/__nx-status' || url.pathname === '/__nx-stop') {
    if (service) { res.writeHead(404).end(); return; }
    const auth = Buffer.from(req.headers.authorization ?? '');
    if (auth.length !== secret.length || !timingSafeEqual(auth, secret)) { res.writeHead(403).end(); return; }
    if (url.pathname === '/__nx-status' && req.method === 'GET') { res.writeHead(204).end(); return; }
    if (url.pathname === '/__nx-stop' && req.method === 'POST') {
      res.writeHead(204).end();
      server.close();
      return;
    }
    res.writeHead(405).end(); return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  try {
    const requested = decodeURIComponent(url.pathname);
    const path = resolve(dist, '.' + (requested === '/' ? '/index.html' : requested));
    if (!path.startsWith(dist + sep)) { res.writeHead(404).end(); return; }
    const file = await realpath(path);
    if (!file.startsWith(dist + sep)) { res.writeHead(404).end(); return; }
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Length': bytes.length });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise((done, failed) => server.once('error', failed).listen(port, '127.0.0.1', done));
if (!service) {
  try {
    await writeFile(statePath, JSON.stringify({ port: server.address().port, token, pid: process.pid }), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    server.close();
    throw error;
  }
  server.once('close', async () => { await unlink(statePath).catch(() => {}); });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
