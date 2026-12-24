import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { at } from './lib.mjs';

// Local preview of dist/. The real site is GitHub Pages.
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const base = at('dist'), port = Number(process.env.PORT) || 4400;
http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(base, path.normalize(url === '/' ? 'index.html' : url));
  if (!file.startsWith(base + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); // audio needs this to seek
  if (range) { const all = fs.readFileSync(file), from = +range[1], to = Math.min(range[2] ? +range[2] : Infinity, all.length - 1);
    if (from > to) { res.writeHead(416); return res.end(); }
    res.writeHead(206, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${all.length}` }); return res.end(all.subarray(from, to + 1)); }
  res.writeHead(200, { 'accept-ranges': 'bytes', 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`Adda is open at http://localhost:${port}`));
