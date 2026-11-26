// Local dev server: serves the static PWA and runs /api/* handlers the same
// way Vercel does (files in api/ exporting GET/POST that take a Web Request).
//   node dev-server.mjs 8080
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function inside(base, target) {
  const rel = path.relative(base, target);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

async function handleApi(req, res, url) {
  const apiRoot = path.join(root, 'api');
  const file = path.join(root, `${url.pathname}.js`);
  if (!inside(apiRoot, file) || url.pathname.split('/').some((p) => p.startsWith('_'))) {
    res.writeHead(404).end('Not found');
    return;
  }
  let mod;
  try {
    mod = await import(pathToFileURL(file).href);
  } catch {
    res.writeHead(404).end('Not found');
    return;
  }
  const handler = mod[req.method];
  if (!handler) {
    res.writeHead(405).end('Method not allowed');
    return;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request(url, {
    method: req.method,
    headers: req.headers,
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
  });
  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function handleStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.join(root, rel);
  if (!inside(root, file) || rel.split('/').some((p) => p.startsWith('.')) || rel.startsWith('/api')) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    if (!(await stat(file)).isFile()) throw new Error('not a file');
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    res.end(body);
  } catch {
    res.writeHead(404).end(`404 Not Found: ${rel}`);
  }
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    try {
      if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
      else await handleStatic(req, res, url);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) res.writeHead(500);
      res.end('Server error');
    }
  })
  .listen(port, () => console.log(`Dev server on http://localhost:${port}/  (API + static)`));
