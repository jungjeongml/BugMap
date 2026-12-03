import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import { test } from 'node:test';
import { createAuthApp } from '../dist/app.mjs';
import { AuthStore } from '../dist/auth/auth.store.mjs';
import { createOpenApiDocument } from '../dist/openapi/export-openapi.mjs';

async function request(app, path) {
  const chunks = [];
  const socket = new Duplex({
    // The in-memory socket has no HTTP connection handler to forward drain events.
    writableHighWaterMark: 128 * 1024,
    read() {},
    write(chunk, _, done) {
      chunks.push(chunk);
      done();
    },
  });
  const req = new IncomingMessage(socket);
  req.method = 'GET';
  req.url = path;
  const res = new ServerResponse(req);
  res.assignSocket(socket);
  const finished = once(res, 'finish');
  app.getHttpServer().emit('request', req, res);
  await finished;
  socket.destroy();
  const payload = Buffer.concat(chunks).toString();
  return { status: res.statusCode, body: payload.slice(payload.indexOf('\r\n\r\n') + 4) };
}

async function createTestApp(t, swaggerEnabled) {
  const store = new AuthStore('postgresql://unused:unused@127.0.0.1:1/unused');
  const app = await createAuthApp(store, {}, undefined, undefined, undefined, swaggerEnabled);
  t.after(() => app.close());
  await app.init();
  return app;
}

test('serves Swagger UI and the exported OpenAPI contract when enabled', async t => {
  const app = await createTestApp(t, true);
  const ui = await request(app, '/docs');
  assert.equal(ui.status, 200);
  assert.match(ui.body, /Swagger UI/);
  assert.equal((await request(app, '/docs/swagger-ui-bundle.js')).status, 200);
  const json = await request(app, '/docs-json');
  assert.equal(json.status, 200);
  const exported = await readFile(new URL('../../openapi/bugmap.json', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(json.body), JSON.parse(exported));
});

test('does not expose the Swagger routes by default', async t => {
  const app = await createTestApp(t);
  for (const path of ['/docs', '/docs/swagger-ui-bundle.js', '/docs-json', '/docs-yaml']) {
    assert.equal((await request(app, path)).status, 404);
  }
});

test('OpenAPI exposes the stable endpoints, errors, auth and the public-only map response', async () => {
  const { paths, components } = await createOpenApiDocument();
  for (const [path, method, id] of [
    ['/v1/media/upload-intents', 'post', 'createMediaUploadIntent'],
    ['/v1/media/{id}/complete', 'post', 'completeMediaUpload'],
    ['/v1/sightings', 'post', 'createSighting'],
    ['/v1/sightings', 'get', 'listMapSightings'],
    ['/v1/sightings/mine', 'get', 'listMySightings'],
    ['/v1/sightings/{id}', 'get', 'getSighting'],
    ['/v1/sightings/{id}/location', 'patch', 'setSightingLocation'],
  ]) {
    assert.equal(paths[path][method].operationId, id);
    assert.ok(paths[path][method].responses['401']);
    assert.ok(paths[path][method].security.some(scheme => Object.hasOwn(scheme, 'bearer')));
    assert.ok(paths[path][method].security.some(scheme => Object.hasOwn(scheme, 'webSession')));
  }
  assert.equal(components.securitySchemes.webSession.in, 'cookie');
  assert.ok(paths['/v1/sightings'].post.parameters.some(p => p.name === 'Idempotency-Key' && p.required));
  assert.ok(paths['/v1/sightings'].post.responses['409']);
  const schemas = components.schemas;
  const deref = ref => schemas[ref.split('/').at(-1)];
  const page = deref(paths['/v1/sightings'].get.responses['200'].content['application/json'].schema.$ref);
  const item = deref(page.properties.items.items.$ref);
  assert.equal(Object.hasOwn(item.properties, 'exactLocation'), false);
  assert.ok(item.required.includes('publicLocation'));
  const mine = deref(paths['/v1/sightings/mine'].get.responses['200'].content['application/json'].schema.$ref);
  assert.ok(mine.required.includes('counts'));
  assert.deepEqual(deref(mine.properties.counts.$ref).required, ['observation', 'collection']);
});
