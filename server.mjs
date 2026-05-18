import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT ?? 4173);
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PROVIDER_BASE_URL = 'https://calendariosnacionales.com/es/v1';
const cache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://${req.headers.host}`);

    if (requestUrl.pathname.startsWith('/api/provider/')) {
      await proxyProviderRequest(requestUrl.pathname, res);
      return;
    }

    await serveStaticFile(requestUrl.pathname, res);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'internal_server_error', message: error.message }));
  }
}).listen(PORT, () => {
  console.log(`Festivos España disponible en http://localhost:${PORT}`);
});

async function proxyProviderRequest(pathname, res) {
  const providerPath = pathname.replace('/api/provider/', '');
  const upstreamUrl = `${PROVIDER_BASE_URL}/${providerPath}`;
  const cached = cache.get(upstreamUrl);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    });
    res.end(cached.body);
    return;
  }

  const upstream = await fetch(upstreamUrl, {
    headers: {
      Accept: 'application/json',
      Referer: 'https://calendariosnacionales.com/es/api/',
      'User-Agent': 'Mozilla/5.0 Festivos-Espana/0.1',
    },
  });

  const body = await upstream.text();

  if (!upstream.ok) {
    res.writeHead(upstream.status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(body || JSON.stringify({ error: 'upstream_error' }));
    return;
  }

  cache.set(upstreamUrl, { timestamp: Date.now(), body });
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=1800',
  });
  res.end(body);
}

async function serveStaticFile(pathname, res) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const normalized = normalize(safePath).replace(/^\.\.(\/|\\|$)/, '');
  const filePath = join(ROOT, normalized);
  const body = await readFile(filePath);
  const extension = extname(filePath);

  res.writeHead(200, {
    'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream',
  });
  res.end(body);
}
