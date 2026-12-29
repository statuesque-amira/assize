import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compilerPath } from './lib/judge.js';
import { createApi, BadRequest } from './lib/api.js';
import { openStore } from './lib/store.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4177;
const api = createApi(openStore(process.env.ASSIZE_DATA || path.join(root, 'data', 'progress.json')));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) { size += c.length; if (size > 300000) throw new BadRequest('That is too long.'); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new BadRequest('Invalid request.'); }
}
const server = http.createServer(async (req, res) => {
  const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' }); res.end(data); };
  const json = (code, data) => send(code, 'application/json; charset=utf-8', JSON.stringify(data));
  try {
    // This server compiles and runs code, so only this computer's own Assize page may talk to it.
    const hosts = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
    if (!hosts.includes(req.headers.host)) return json(403, { error: 'Forbidden' });
    if (req.headers.origin && !hosts.some(h => req.headers.origin === `http://${h}`)) return json(403, { error: 'Forbidden' });
    const url = new URL(req.url, 'http://localhost');
    const name = url.pathname.startsWith('/api/') ? url.pathname.slice(5) : '';
    if (Object.hasOwn(api, name) && req.method === (name === 'all' ? 'GET' : 'POST')) {
      if (req.method === 'POST' && !/^application\/json\b/.test(req.headers['content-type'] ?? '')) return json(415, { error: 'JSON only' });
      return json(200, await api[name](req.method === 'POST' ? await body(req) : {}));
    }
    if (req.method !== 'GET') return json(404, { error: 'Not found' });
    const rel = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const base = rel.startsWith('/shared/') ? path.join(root, 'shared') : path.join(root, 'public');
    const file = path.join(base, rel.replace(/^\/shared\//, '/'));
    if (!file.startsWith(base + path.sep)) return json(404, { error: 'Not found' });
    return send(200, MIME[path.extname(file)] ?? 'application/octet-stream', await fs.readFile(file));
  } catch (e) {
    if (e instanceof BadRequest || e instanceof URIError) return json(400, { error: e.message });
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return json(404, { error: 'Not found' });
    console.error(e);
    json(500, { error: 'Something failed inside Assize. The details are in its window.' });
  }
});
server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Assize may already be running: http://localhost:${PORT}` : e);
  process.exit(1);
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Assize is in session: http://localhost:${PORT}`);
  if (!compilerPath) console.log('Warning: gcc was not found, so C programs cannot be judged.');
});
