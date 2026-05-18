const PROVIDER_BASE_URL = 'https://calendariosnacionales.com/es/v1';
const ALLOWED_PATH = /^[A-Za-z0-9._/-]+$/;

export default async function handler(request, response) {
  const rawPath = Array.isArray(request.query.path)
    ? request.query.path.join('/')
    : request.query.path;

  if (!rawPath || !ALLOWED_PATH.test(rawPath) || rawPath.includes('..')) {
    response.status(400).json({ error: 'invalid_provider_path' });
    return;
  }

  const upstreamUrl = `${PROVIDER_BASE_URL}/${rawPath}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        Accept: 'application/json',
        Referer: 'https://calendariosnacionales.com/es/api/',
        'User-Agent': 'Mozilla/5.0 Festivos-Espana/0.1',
      },
    });

    const body = await upstream.text();

    response.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    response.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'application/json; charset=utf-8');
    response.status(upstream.status).send(body);
  } catch {
    response.status(502).json({ error: 'upstream_unavailable' });
  }
}
