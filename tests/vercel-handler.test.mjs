import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/provider.js';

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
    send(value) {
      this.body = value;
      return this;
    },
  };
}

test('vercel proxy rejects invalid upstream paths', async () => {
  const response = createResponse();
  await handler({ query: { path: '../secrets' }, url: '/api/provider?path=../secrets' }, response);
  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { error: 'invalid_provider_path' });
});

test('vercel proxy forwards valid paths and caches CDN responses', async () => {
  const originalFetch = global.fetch;
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://calendariosnacionales.com/es/v1/2026/comunidades.json');
    assert.equal(options.headers.Accept, 'application/json');
    return new Response('{"ok":true}', {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  };

  const response = createResponse();
  await handler({ query: { path: '2026/comunidades.json' }, url: '/api/provider?path=2026/comunidades.json' }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body, '{"ok":true}');
  assert.equal(response.headers['Cache-Control'], 's-maxage=1800, stale-while-revalidate=86400');
  assert.equal(response.headers['Content-Type'], 'application/json; charset=utf-8');

  global.fetch = originalFetch;
});
