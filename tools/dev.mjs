// Local server for testing: static files with the production headers, the API
// functions, and an in-memory stand-in for the blob store.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const port = Number(process.env.PORT || 8888);
process.env.ASSESSOR_PASSCODE ??= 'local-passcode-for-testing';
process.env.SESSION_SECRET ??= 'local-session-secret-for-testing-only';

export function memoryStore() {
  const data = new Map();
  let n = 0;
  const stats = { reads: 0, writes: 0, lists: 0 };
  return {
    data, stats,
    async getWithMetadata(key) { stats.reads++; const v = data.get(key); return v ? { data: JSON.parse(v.body), etag: v.etag } : null; },
    async setJSON(key, value, opts = {}) {
      const cur = data.get(key);
      if (opts.onlyIfNew && cur) return { modified: false };
      if (opts.onlyIfMatch && cur?.etag !== opts.onlyIfMatch) return { modified: false };
      stats.writes++;
      const etag = `"e${++n}"`;
      data.set(key, { body: JSON.stringify(value), etag });
      return { modified: true, etag };
    },
    async list({ prefix = '' } = {}) { stats.lists++; return { blobs: [...data].filter(([k]) => k.startsWith(prefix)).map(([key, v]) => ({ key, etag: v.etag })) }; }
  };
}
globalThis.__hwStore ??= memoryStore();

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
const toml = fs.readFileSync(root + 'netlify.toml', 'utf8');
const csp = toml.match(/Content-Security-Policy = "([^"]+)"/)[1];

const functions = new Map();
for (const file of fs.readdirSync(root + 'netlify/functions')) {
  const mod = await import(root + 'netlify/functions/' + file);
  functions.set(mod.config?.path ?? `/api/${file.replace(/\.mjs$/, '')}`, mod.default);
}

export const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const fn = functions.get(url.pathname);
    if (fn) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const out = await fn(request, { ip: req.socket.remoteAddress });
      const headers = Object.fromEntries(out.headers);
      // The session cookie is marked Secure, which plain http would drop in a test browser.
      if (headers['set-cookie']) headers['set-cookie'] = headers['set-cookie'].replace(/; *Secure/i, '');
      res.writeHead(out.status, headers);
      res.end(Buffer.from(await out.arrayBuffer()));
      return;
    }
    let file = path.normalize(path.join(root, 'public', decodeURIComponent(url.pathname)));
    if (!file.startsWith(path.join(root, 'public'))) { res.writeHead(403); return res.end(); }
    if (url.pathname === '/') file = path.join(root, 'public/index.html');
    if (url.pathname === '/assessor') file = path.join(root, 'public/assessor.html');
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': csp, 'x-content-type-options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end();
  }
});
server.listen(port, () => console.log(`http://localhost:${port}`));
