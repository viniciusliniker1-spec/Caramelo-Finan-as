// Servidor local/hospedado: serve o app e a rota /api/sync. Uso: node server/server.mjs
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { route as route1 } from './sync-core.mjs'; import { routeWa } from './wa-core.mjs';
const route = async (req, env) => (await route1(req, env)) || (await routeWa(req, env));
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
for (const f of [join(here, '.env'), join(root, '.env')]) if (existsSync(f)) readFileSync(f, 'utf8').split(/\r?\n/).forEach(l => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); });
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/styles.css': 'styles.css', '/app.js': 'app.js', '/sw.js': 'sw.js', '/manifest.webmanifest': 'manifest.webmanifest', '/icon.svg': 'icon.svg', '/icon-192.png': 'icon-192.png', '/icon-512.png': 'icon-512.png' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    let body = ''; for await (const c of req) body += c;
    const r = await route(new Request(url, { method: req.method, headers: Object.fromEntries(Object.entries(req.headers).filter(([, v]) => typeof v === 'string')), body: req.method === 'GET' ? undefined : body }), process.env) || new Response('{}', { status: 404 });
    res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text());
  }
  const f = FILES[url.pathname];
  if (!f) { res.writeHead(404); return res.end('Não encontrado'); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(join(root, f)));
}).listen(+process.env.PORT || 8787, () => console.log('Caramelo em http://localhost:' + (process.env.PORT || 8787)));
