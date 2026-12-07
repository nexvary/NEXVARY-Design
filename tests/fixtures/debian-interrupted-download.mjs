import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { join } from 'node:path';

const directory = process.argv[2];
const server = createServer({
  cert: readFileSync(join(directory, 'ca.pem')),
  key: readFileSync(join(directory, 'key.pem')),
}, (_, response) => {
  response.writeHead(200, { 'Content-Length': 10000 });
  response.write('partial', () => writeFileSync(join(directory, 'partial-sent'), 'partial'));
  setTimeout(() => response.destroy(), 100);
});
server.listen(0, '127.0.0.1', () => writeFileSync(join(directory, 'https-port'), String(server.address().port)));
