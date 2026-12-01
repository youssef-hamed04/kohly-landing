// Runs the dashboard on this computer without Cloudflare or GitHub: edits are
// saved straight into content/ and assets/uploads/. Commit and push to publish.
// Usage: node dashboard/dev.mjs   → http://127.0.0.1:8787/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApi, json } from './src/api.js';
import { FileStore } from './src/store-files.js';
import { UI_FILES, uiResponse, withSecurityHeaders, isTrustedWrite } from './src/http.js';
import { embedBrand } from './brand.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const store = new FileStore(repo);
const port = Number(process.env.PORT) || 8787;
const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };

async function route(request) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith('/api/')) {
    if (!isTrustedWrite(request)) return withSecurityHeaders(json(403, { error: 'forbidden', message: 'طلب غير مسموح.' }));
    return withSecurityHeaders(await handleApi(request, { store, user: 'local' }));
  }
  if (UI_FILES[pathname] && request.method === 'GET') {
    const [file, type] = UI_FILES[pathname];
    return uiResponse(await embedBrand(await readFile(resolve(here, 'src', file), 'utf8')), type);
  }
  // Image previews: the project's own assets.
  if (pathname.startsWith('/assets/') && types[extname(pathname).toLowerCase()]) {
    const target = resolve(repo, `.${decodeURIComponent(pathname)}`);
    if (target.startsWith(resolve(repo, 'assets') + sep)) {
      try { return new Response(await readFile(target), { headers: { 'content-type': types[extname(target).toLowerCase()], 'cache-control': 'no-store' } }); } catch {}
    }
  }
  return new Response('Not found', { status: 404 });
}

createServer(async (req, res) => {
  try {
    const url = `http://${req.headers.host}${req.url}`;
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const request = new Request(url, { method: req.method, headers: req.headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: 'half' });
    const response = await route(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end('Server error');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Dashboard (local files): http://127.0.0.1:${port}/`);
  console.log('Saves go straight to content/ and assets/uploads/. Commit and push to publish.');
});
