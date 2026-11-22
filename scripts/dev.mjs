import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from './build.mjs';

const output = resolve(root, '_site');
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.yml': 'text/yaml; charset=utf-8', '.yaml': 'text/yaml; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.pdf': 'application/pdf',
};
// A fresh process reloads edited build modules, avoiding the ESM module cache.
function rebuild() {
  const result = spawnSync(process.execPath, [resolve(root, 'scripts/build.mjs')], { cwd: root, stdio: 'inherit', windowsHide: true });
  if (result.error) console.error(result.error.message);
  return result.status === 0;
}
if (!rebuild()) process.exit(1);

const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (pathname.includes('\\') || pathname.includes('\0')) throw new Error('Invalid path');
    let target = resolve(output, '.' + pathname);
    if (target !== output && !target.startsWith(output + sep)) throw new Error('Invalid path');
    let status = 200;
    try {
      if ((await stat(target)).isDirectory()) {
        if (!pathname.endsWith('/')) { res.writeHead(301, { Location: pathname + '/' }); res.end(); return; }
        target = resolve(target, 'index.html');
      }
      if (!(await stat(target)).isFile()) throw new Error('Not a file');
    } catch { target = resolve(output, '404.html'); status = 404; }
    const body = await readFile(target);
    res.writeHead(status, { 'Content-Type': types[extname(target).toLowerCase()] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Bad request'); }
});
let timer;
const watchers = ['content', 'scripts', 'assets', 'admin'].map(folder => watch(resolve(root, folder), { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(() => { if (!rebuild()) console.error('Rebuild failed; fix the content and save again.'); }, 150);
}));
server.on('error', error => { console.error(`Server failed: ${error.message}`); watchers.forEach(w => w.close()); process.exitCode = 1; });
server.listen(8000, '127.0.0.1', () => {
  console.log('Arabic: http://127.0.0.1:8000/\nEnglish: http://127.0.0.1:8000/en/\nDashboard: http://127.0.0.1:8000/admin/');
  console.log('Watching content/, scripts/, assets/, admin/. Restart this command after editing dev.mjs.');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  clearTimeout(timer); watchers.forEach(w => w.close()); server.close();
});
