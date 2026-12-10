import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectMyPageRuntime } from '../runtime.mjs';

function fixture(overrides = {}) {
  const calls = [];
  const request = async (url, options) => {
    const { pathname } = new URL(url);
    calls.push([pathname, options]);
    return Response.json({ message: 'Unauthorized' }, { status: overrides[pathname] ?? 401 });
  };
  return { calls, request };
}

test('public runtime probe checks the real same-origin proxy without submitting a nickname', async () => {
  const mock = fixture();
  const result = await inspectMyPageRuntime('http://localhost:8081', mock.request);
  assert.equal(result.status, 'ready');
  assert.deepEqual(mock.calls.map(([path]) => path), ['/v1/auth/web/session', '/v1/sightings/mine', '/v1/auth/web/nickname/edit']);
  const options = mock.calls.at(-1)[1];
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Origin, 'http://localhost:8081');
  assert.equal(options.body, '{}');
  assert.equal(options.redirect, 'manual');
});

test('an old API route or a response from the wrong web service fails', async () => {
  const mock = fixture({ '/v1/auth/web/nickname/edit': 404, '/v1/sightings/mine': 200 });
  const result = await inspectMyPageRuntime('https://bugmap.example', mock.request);
  assert.equal(result.status, 'blocked');
  assert.deepEqual(result.checks.filter(check => !check.ok).map(check => check.status), [200, 404]);
  const html = await inspectMyPageRuntime('https://bugmap.example',
    async () => new Response('<html></html>', { status: 401, headers: { 'Content-Type': 'text/html' } }));
  assert.equal(html.status, 'blocked');
});

test('transport errors and disallowed target URLs are explicit', async () => {
  const result = await inspectMyPageRuntime('https://bugmap.example', async () => { throw new Error('offline'); });
  assert.equal(result.status, 'blocked');
  assert.ok(result.checks.every(check => check.status === null));
  for (const target of ['http://bugmap.example', 'https://account:password@bugmap.example', 'https://bugmap.example/path']) {
    await assert.rejects(inspectMyPageRuntime(target), /origin/i);
  }
});
