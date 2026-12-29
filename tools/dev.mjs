// Local copy of the Vercel setup: public/ files, api/ functions, and the same headers.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';

const root = resolve(import.meta.dirname, '..'), pub = join(root, 'public');
const port = Number(process.argv[2] || process.env.PORT || 8180);
if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
const rules = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).headers;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain', '.png': 'image/png', '.xml': 'application/xml' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  for (const r of rules) if (new RegExp(`^${r.source}$`).test(url.pathname)) for (const h of r.headers) if (h.key !== 'Strict-Transport-Security') res.setHeader(h.key, h.value);
  try {
    const api = url.pathname.match(/^\/api\/([a-z-]+)$/);
    if (api) {
      const file = join(root, 'api', api[1] + '.js');
      if (!existsSync(file)) { res.writeHead(404).end(); return; }
      const fn = (await import(pathToFileURL(file)))[req.method];
      if (!fn) { res.writeHead(405).end(); return; }
      const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'));
      headers.set('x-real-ip', req.socket.remoteAddress);
      const out = await fn(new Request(url, { method: req.method, headers, ...(req.method === 'POST' && { body: Readable.toWeb(req), duplex: 'half' }) }));
      res.writeHead(out.status, Object.fromEntries(out.headers));
      if (out.body) Readable.fromWeb(out.body).on('error', () => res.destroy()).pipe(res); else res.end();
      return;
    }
    let file = normalize(join(pub, decodeURIComponent(url.pathname)));
    if (!file.startsWith(pub)) { res.writeHead(403).end(); return; }
    if (url.pathname.endsWith('/')) file = join(file, 'index.html');
    else if (!extname(file)) file += '.html';
    if (!existsSync(file)) { res.writeHead(404).end('Not found'); return; }
    const size = statSync(file).size, range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    if (range) {
      const from = range[1] ? +range[1] : size - +range[2], to = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
      res.writeHead(206, { 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': to - from + 1 });
      createReadStream(file, { start: from, end: to }).pipe(res);
    } else { res.writeHead(200, { 'Content-Length': size }); createReadStream(file).pipe(res); }
  } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }
}).listen(port, '127.0.0.1', () => console.log(`Adillu: http://localhost:${port}`));
