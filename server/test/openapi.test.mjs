import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOpenApiDocument } from '../dist/openapi/export-openapi.mjs';

test('OpenAPI exposes the stable endpoints, errors, auth and the public-only map response', async () => {
  const { paths, components } = await createOpenApiDocument();
  for (const [path, method, id] of [
    ['/v1/media/upload-intents', 'post', 'createMediaUploadIntent'],
    ['/v1/media/{id}/complete', 'post', 'completeMediaUpload'],
    ['/v1/sightings', 'post', 'createSighting'],
    ['/v1/sightings', 'get', 'listMapSightings'],
    ['/v1/sightings/mine', 'get', 'listMySightings'],
    ['/v1/sightings/{id}', 'get', 'getSighting'],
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
});
