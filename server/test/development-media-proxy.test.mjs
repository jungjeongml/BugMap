import assert from 'node:assert/strict';
import { Readable, Writable } from 'node:stream';
import { test } from 'node:test';
import { createMediaProxy } from '../dist/media/development-media-proxy.mjs';
import { createObjectStorage } from '../dist/media/object-storage.mjs';

const upstream = 'http://127.0.0.1:8333';
const publicOrigin = 'https://bugmap.example.test';
const webOrigin = 'http://localhost:8081';

function request(proxy, url, method, headers = {}, bytes = []) {
  const input = Object.assign(Readable.from(bytes), { url: new URL(url).pathname, method, headers });
  const payload = [];
  const reply = Object.assign(new Writable({ write(chunk, _, done) { payload.push(chunk); done(); } }), {
    headers: {}, setHeader(name, value) { this.headers[name] = value; },
  });
  return proxy.handle(input, reply, () => { reply.statusCode = 404; reply.end(); }).then(() => ({
    status: reply.statusCode, headers: reply.headers, body: Buffer.concat(payload).toString(),
  }));
}

test('relays a signed upload and read through the API origin', async () => {
  const target = `${upstream}/bucket/object?X-Amz-Signature=private`;
  const calls = [];
  const proxy = createMediaProxy(publicOrigin, upstream, webOrigin, async (url, init) => {
    calls.push({ url: String(url), ...init });
    return init.method === 'PUT' ? new Response(null) : new Response('image');
  });
  const upload = proxy.sign(target, Date.now() + 60_000, { mimeType: 'image/jpeg', byteSize: 5 });
  const read = proxy.sign(target, Date.now() + 60_000);
  assert.equal(new URL(upload).origin, publicOrigin);
  const preflight = await request(proxy, upload, 'OPTIONS', { origin: webOrigin, 'access-control-request-method': 'PUT' });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers['Access-Control-Allow-Origin'], webOrigin);
  assert.equal((await request(proxy, upload, 'PUT', { 'content-type': 'image/jpeg' }, [Buffer.from('photo')])).status, 200);
  assert.equal((await request(proxy, read, 'GET')).body, 'image');
  assert.deepEqual(calls.map(call => [call.method, call.url, call.redirect]), [['PUT', target, 'error'], ['GET', target, 'error']]);
  assert.equal(calls[0].body.toString(), 'photo');
});

test('rejects expired and tampered URLs, wrong methods and unexpected upload bytes before contacting S3', async () => {
  const proxy = createMediaProxy(publicOrigin, upstream, webOrigin, () => assert.fail('Reached storage'));
  const target = `${upstream}/bucket/object?X-Amz-Signature=private`;
  const upload = proxy.sign(target, Date.now() + 60_000, { mimeType: 'image/jpeg', byteSize: 5 });
  const expired = proxy.sign(target, Date.now() - 1);
  assert.equal((await request(proxy, upload, 'GET')).status, 404);
  assert.equal((await request(proxy, upload.replace(/.$/, char => char === 'a' ? 'b' : 'a'), 'PUT')).status, 404);
  assert.equal((await request(proxy, expired, 'GET')).status, 404);
  assert.equal((await request(proxy, upload, 'OPTIONS', {
    origin: 'https://other.example.test', 'access-control-request-method': 'PUT',
  })).status, 403);
  assert.equal((await request(proxy, upload, 'PUT', { 'content-type': 'image/png' })).status, 400);
  assert.equal((await request(proxy, upload, 'PUT', { 'content-type': 'image/jpeg' }, [Buffer.from('less')])).status, 400);
  assert.equal((await request(proxy, upload, 'PUT', { 'content-type': 'image/jpeg' }, [Buffer.from('larger')])).status, 413);
  assert.throws(() => proxy.sign('http://other.example/bucket', Date.now() + 60_000));
});

test('wraps actual S3 signatures while keeping the direct configuration available', async () => {
  const env = {
    MEDIA_S3_ENDPOINT: upstream, MEDIA_S3_BUCKET: 'bugmap-media',
    MEDIA_S3_ACCESS_KEY: 'test-access', MEDIA_S3_SECRET_KEY: 'test-secret',
  };
  const reached = [];
  const proxy = createMediaProxy(publicOrigin, upstream, undefined, async url => {
    const target = new URL(url);
    assert.equal(target.origin, upstream);
    assert.ok(target.searchParams.has('X-Amz-Signature'));
    reached.push(target.pathname);
    return new Response('photo');
  });
  const direct = createObjectStorage(env);
  const storage = createObjectStorage(env, proxy.sign);
  const signedAt = new Date();
  const upload = await storage.signUpload('photo-id', 'image/jpeg', 5, signedAt);
  const read = await storage.signMediaRead('published/photo-id/variant', 'thumbnail');
  assert.equal(new URL(await direct.signUpload('photo-id', 'image/jpeg', 5, signedAt)).origin, upstream);
  assert.equal(new URL(upload).origin, publicOrigin);
  assert.equal(new URL(read).origin, publicOrigin);
  assert.equal((await request(proxy, upload, 'PUT', {
    'content-type': 'image/jpeg', 'content-length': '5',
  }, [Buffer.from('photo')])).status, 200);
  assert.equal((await request(proxy, read, 'GET')).status, 200);
  assert.deepEqual(reached, ['/bugmap-media/temporary/photo-id', '/bugmap-media/published/photo-id/variant/thumbnail.jpg']);
  assert.throws(() => createMediaProxy(publicOrigin, 'https://external.example.test'));
});
