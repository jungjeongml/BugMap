import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { compileProxyRoutes } from '../guard.mjs';

const read = file => readFileSync(new URL('../../../openapi/' + file, import.meta.url), 'utf8');
const id = '12345678-1234-4123-8234-123456789abc';

test('existing routes preserve strict verbs, UUIDs and post kinds', () => {
  const matches = compileProxyRoutes(read('web-proxy.routes'), JSON.parse(read('bugmap.json')));
  for (const [verb, path] of [
    ['GET', 'community/posts/mine'], ['GET', 'community/posts/mine/free-post/' + id],
    ['GET', 'community/posts/mine/adoption/' + id], ['POST', 'media/upload-intents'],
    ['POST', 'media/' + id + '/complete'], ['GET', 'sightings'], ['POST', 'sightings'],
    ['GET', 'sightings/mine'], ['GET', 'sightings/' + id], ['PATCH', 'sightings/' + id + '/location'],
  ]) assert.ok(matches(verb, '/v1/' + path), path);
  for (const path of ['community/posts/mine/all/' + id, 'sightings/' + '-'.repeat(36),
    'sightings/' + id + '/', 'sightings/%2e%2e', 'sightings//mine', 'auth/web/session'])
    assert.equal(matches('GET', '/v1/' + path), false, path);
});

test('Metro forwards only allowed routes and headers to loopback', async t => {
  async function listen(handler) {
    const server = createServer(handler);
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    return server.address().port;
  }
  const oldPort = process.env.BUGMAP_WEB_AUTH_LOCAL_PORT;
  t.after(() => {
    if (oldPort === undefined) delete process.env.BUGMAP_WEB_AUTH_LOCAL_PORT;
    else process.env.BUGMAP_WEB_AUTH_LOCAL_PORT = oldPort;
  });
  const seen = [];
  process.env.BUGMAP_WEB_AUTH_LOCAL_PORT = String(await listen((req, res) => {
    seen.push(req);
    res.end('api');
  }));
  const config = createRequire(import.meta.url)('../../../metro.config.js');
  const port = await listen(config.server.enhanceMiddleware((req, res) => res.end('metro'), {}));
  const get = (path, method = 'GET') => fetch('http://127.0.0.1:' + port + path, {
    method, headers: { cookie: 'session=test', authorization: 'Bearer test', 'x-extra': 'test', origin: 'http://localhost:8081' },
  });
  assert.equal(await (await get('/v1/sightings?cursor=abc')).text(), 'api');
  assert.equal(seen[0].url, '/v1/sightings?cursor=abc');
  assert.equal(seen[0].headers.cookie, 'session=test');
  assert.equal(seen[0].headers.origin, 'http://localhost:8081');
  assert.equal(seen[0].headers.authorization, undefined);
  assert.equal(seen[0].headers['x-extra'], undefined);
  assert.equal(await (await get('/v1/auth/web/session')).text(), 'api');
  assert.equal(await (await get('/v1/auth/web/session', 'POST')).text(), 'metro');
  assert.equal(await (await get('/v1/internal/secret')).text(), 'metro');
  assert.equal(seen.length, 2);
  process.env.BUGMAP_WEB_AUTH_LOCAL_PORT = '0';
  assert.equal((await get('/v1/sightings')).status, 502);
});
