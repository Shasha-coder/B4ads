// Tiny static server with HTTP Range support (needed for video seeking locally).
// Usage: node dev-server.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || 8000);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

http
  .createServer((req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.normalize(path.join(root, urlPath === '/' ? 'index.html' : urlPath));
      if (!filePath.startsWith(root)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404).end('Not found');
        return;
      }
      const stat = fs.statSync(filePath);
      const type = types[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.setHeader('Content-Type', type);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'no-cache');
      const range = req.headers.range;
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (m) {
          const start = m[1] === '' ? Math.max(0, stat.size - Number(m[2])) : Number(m[1]);
          const end = m[2] === '' || m[1] === '' ? stat.size - 1 : Math.min(Number(m[2]), stat.size - 1);
          if (start <= end && start < stat.size) {
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${stat.size}`,
              'Content-Length': end - start + 1,
            });
            fs.createReadStream(filePath, {start, end}).pipe(res);
            return;
          }
          res.writeHead(416, {'Content-Range': `bytes */${stat.size}`}).end();
          return;
        }
      }
      res.writeHead(200, {'Content-Length': stat.size});
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(filePath).pipe(res);
    } catch (e) {
      res.writeHead(500).end('Server error');
    }
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`Adillu dev server → http://127.0.0.1:${port}/`);
  });
