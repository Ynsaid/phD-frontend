import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.mjs';

const origin = 'https://phdalgeria.space';
const target = 'https://backend.example.com';
const env = {
  API_ORIGIN: target,
  PROXY_SHARED_SECRET: 'a'.repeat(64),
  ASSETS: { fetch: async () => new Response('SPA') },
};

function client(path, init = {}) {
  const headers = new Headers(init.headers);
  headers.set('CF-Connecting-IP', '192.0.2.1');
  return new Request(origin + path, { ...init, headers });
}

test('public JSON API uses fixed origin and keeps SPA separate', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([String(url), init]);
    return Response.json([]);
  });
  assert.equal(await (await worker.fetch(client('/exams'), env)).text(), 'SPA');
  const response = await worker.fetch(client('/api/v1/fields'), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], target + '/api/v1/fields');
  assert.equal(calls[0][1].redirect, 'manual');
});

test('normal same-origin write streams the body and preserves response cookie', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(String(url), target + '/api/v1/reports');
    assert.equal(init.headers.get('origin'), origin);
    assert.equal(await new Response(init.body).text(), '{"reason":"OTHER"}');
    const headers = new Headers({'Content-Type':'application/json'});
    headers.append('Set-Cookie','example=1; Secure; HttpOnly; SameSite=Lax; Path=/');
    headers.append('Set-Cookie','example2=2; Secure; HttpOnly; SameSite=Lax; Path=/');
    return new Response('{}', {status:201, headers});
  });
  const request = client('/api/v1/reports', {
    method: 'POST',
    headers: {'Origin':origin,'Content-Type':'application/json'},
    body: '{"reason":"OTHER"}',
  });
  const result = await worker.fetch(request, env);
  assert.equal(result.status,201);
  assert.equal(result.headers.getSetCookie().length,2);
});

test('unavailable upstream is returned as JSON 503', async (t) => {
  t.mock.method(globalThis,'fetch',async()=>new Response('<html>Starting</html>',{headers:{'Content-Type':'text/html'}}));
  const result = await worker.fetch(client('/api/v1/health'), env);
  assert.equal(result.status,503);
  assert.equal((await result.json()).statusCode,503);
});


test('missing or malformed backend never receives requests; static pages still load', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  for (const API_ORIGIN of [undefined, '', 'invalid', origin, 'http://backend.example.com',
    target + '/api', target + '?x=1', target + '#frag', 'https://user@backend.example.com']) {
    const config = { ...env, API_ORIGIN };
    for (const path of ['/api/v1/fields', '/sitemap.xml']) {
      assert.equal((await worker.fetch(client(path), config)).status, 503);
    }
    assert.equal(await (await worker.fetch(client('/fields/cs'), config)).text(), 'SPA');
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('sitemap uses the configured origin without forwarding cookies', async (t) => {
  const call = t.mock.method(globalThis, 'fetch', async () => Response.json({ paths: ['/', '/about', '/exams', '/fields', '/universities'] }));
  const result = await worker.fetch(client('/sitemap.xml', { headers: { cookie: 'sample=1' } }),
    { ...env, API_ORIGIN: target + '/' });
  assert.equal(result.status, 200);
  const [url, options] = call.mock.calls[0].arguments;
  assert.equal(String(url), target + '/api/v1/sitemap/urls');
  assert.equal(options.headers.has('cookie'), false);
  assert.equal(options.headers.get('x-phd-proxy-secret'), env.PROXY_SHARED_SECRET);
});
