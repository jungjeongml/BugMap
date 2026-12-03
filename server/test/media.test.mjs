import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import sharp from 'sharp';
import { test } from 'node:test';
import { json, launchRecords } from './support/records.mjs';

test('public signing endpoints require HTTPS and distinct credentials', async () => {
  const { createObjectStorage } = await import('../dist/media/object-storage.mjs');
  const local = { MEDIA_S3_ENDPOINT: 'http://127.0.0.1:8333', MEDIA_S3_BUCKET: 'dev', MEDIA_S3_ACCESS_KEY: 'bugmap-media-dev', MEDIA_S3_SECRET_KEY: 'bugmap-media-dev-secret' };
  assert.ok(createObjectStorage(local));
  assert.ok(createObjectStorage({ ...local, MEDIA_S3_PUBLIC_ENDPOINT: '' }));
  assert.throws(() => createObjectStorage({ ...local, MEDIA_S3_PUBLIC_ENDPOINT: 'https://storage.example.test' }), /non-default/);
  const distinct = { ...local, MEDIA_S3_ACCESS_KEY: 'test-key', MEDIA_S3_SECRET_KEY: 'test-secret' };
  assert.throws(() => createObjectStorage({ ...distinct, MEDIA_S3_PUBLIC_ENDPOINT: 'http://storage.example.test' }), /HTTPS/);
  assert.ok(createObjectStorage({ ...distinct, MEDIA_S3_PUBLIC_ENDPOINT: 'https://storage.example.test' }));
});

test('pruning continues past a complete batch with repeated storage failures', async t => {
  const { MediaStore } = await import('../dist/media/media.store.mjs');
  const storage = memoryBucket();
  const app = await launchRecords(t, { storage });
  const owner = await app.login('cleanup-progress');
  const now = Date.now() - 120_000;
  const rows = Array.from({ length: 101 }, (_, index) => {
    const id = randomUUID();
    return { id, ownerId: owner.userId, objectKey: `temporary/${id}`, mimeType: 'image/jpeg', byteSize: 1n,
      expiresAt: new Date(now + (index < 51 ? -60_000 : 60_000) + index * 100) };
  });
  await app.store.db.mediaAsset.createMany({ data: rows });
  const blocked = new Set(rows.slice(0, 50).map(row => row.id));
  const clean = storage.deleteMediaArtifacts.bind(storage);
  storage.deleteMediaArtifacts = async id => { if (blocked.has(id)) throw new Error('object unavailable'); await clean(id); };
  const media = new MediaStore(app.store.db, storage);
  t.mock.timers.enable({ apis: ['Date'], now });
  await assert.rejects(media.pruneExpired(), AggregateError);
  t.mock.timers.setTime(now + 120_000);
  assert.equal(await media.pruneExpired(), 1);
  blocked.clear();
  assert.equal(await media.pruneExpired(), 50);
  assert.equal(await app.store.db.mediaAsset.count(), 50);
});

function memoryBucket() {
  const objects = new Map();
  return {
    objects,
    signUpload: async (id) => 'https://write.example/temporary/' + id,
    signMediaRead: async (key, variant) => 'https://read.example/' + key + '/' + variant + '.jpg',
    readTemporary: async (id) => objects.get('temporary/' + id),
    async writePublished(key, image, thumbnail) {
      objects.set(key + '/image.jpg', image);
      objects.set(key + '/thumbnail.jpg', thumbnail);
    },
    async deleteMediaArtifacts(id, keep) {
      objects.delete('temporary/' + id);
      for (const key of objects.keys()) {
        if (key.startsWith('published/' + id + '/') && !key.startsWith(keep + '/')) objects.delete(key);
      }
    },
  };
}

const jpeg = () => sharp({ create: { width: 64, height: 48, channels: 3, background: '#69a531' } })
  .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '37/1 30/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '127/1 0/1 0/1' } })
  .jpeg().toBuffer();

function mediaRequests(app, owner) {
  return {
    intent: (byteSize, mimeType = 'image/jpeg') => app.request('media/upload-intents', {
      method: 'POST', session: owner, body: { mimeType, byteSize },
    }),
    complete: (id, session = owner) => app.request(`media/${id}/complete`, { method: 'POST', session }),
  };
}

test('media completion checks ownership, expiry and payload, and strips location metadata on concurrent completion', async t => {
  const storage = memoryBucket();
  const app = await launchRecords(t, { storage });
  const owner = await app.login('owner');
  const other = await app.login('other');
  const { intent, complete } = mediaRequests(app, owner);
  const image = await jpeg();
  assert.ok((await sharp(image).metadata()).exif);
  const { mediaId, uploadUrl, expiresAt } = await json(await intent(image.length), 201);
  assert.match(uploadUrl, /\/temporary\//);
  assert.ok(Date.parse(expiresAt) > Date.now());
  assert.equal((await complete(mediaId, other)).status, 404);
  assert.equal((await complete(mediaId)).status, 409);
  assert.equal((await intent(10 * 1024 * 1024 + 1)).status, 400);

  const key = 'temporary/' + mediaId;
  storage.objects.set(key, image.subarray(0, -1));
  assert.equal((await complete(mediaId)).status, 400);
  storage.objects.set(key, Buffer.alloc(image.length));
  assert.equal((await complete(mediaId)).status, 400);
  const mismatched = await json(await intent(image.length, 'image/png'), 201);
  storage.objects.set('temporary/' + mismatched.mediaId, image);
  assert.equal((await complete(mismatched.mediaId)).status, 400);
  await app.pool.query("UPDATE media_assets SET expires_at = now() - interval '1 day' WHERE id = $1", [mismatched.mediaId]);
  assert.equal((await complete(mismatched.mediaId)).status, 410);

  storage.objects.set(key, image);
  const responses = await Promise.all([complete(mediaId), complete(mediaId)]);
  for (const response of responses) assert.deepEqual(await json(response, 200), { mediaId, status: 'uploaded' });
  const { rows: [asset] } = await app.pool.query('SELECT object_key FROM media_assets WHERE id = $1', [mediaId]);
  const published = [...storage.objects].filter(([object]) => object.startsWith('published/'));
  assert.equal(published.length, 2);
  for (const [, bytes] of published) {
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, 'jpeg');
    assert.equal(metadata.exif, undefined);
  }
  storage.objects.set(key, Buffer.alloc(image.length));
  assert.deepEqual(await json(await complete(mediaId), 200), { mediaId, status: 'uploaded' });
  assert.ok(storage.objects.get(asset.object_key + '/image.jpg').equals(published[0][1]));
});

test('media pruning removes expired reservations and temporary bytes without removing attached photos', async t => {
  const storage = memoryBucket();
  const { MediaStore } = await import('../dist/media/media.store.mjs');
  const app = await launchRecords(t, { storage });
  const owner = await app.login('owner');
  const { intent, complete } = mediaRequests(app, owner);
  const image = await jpeg();
  const expired = await json(await intent(image.length), 201);
  const attached = await json(await intent(image.length), 201);
  for (const item of [expired, attached]) {
    storage.objects.set('temporary/' + item.mediaId, image);
    await json(await complete(item.mediaId), 200);
  }
  await json(await app.request('sightings', {
    method: 'POST', session: owner, headers: { 'idempotency-key': 'prune' },
    body: { mediaIds: [attached.mediaId], speciesLabel: '벌', kind: 'observed', occurredAt: '2026-11-26T13:15:26.000Z' },
  }), 201);
  await app.pool.query("UPDATE media_assets SET expires_at = now() - interval '1 day'");
  const media = new MediaStore(app.store.db, storage);
  assert.equal(await media.pruneExpired(), 2);
  assert.equal(await media.pruneExpired(), 0);
  const { rows } = await app.pool.query('SELECT id, status, cleaned_at FROM media_assets');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, attached.mediaId);
  assert.equal(rows[0].status, 'attached');
  assert.ok(rows[0].cleaned_at);
  assert.deepEqual(await json(await complete(attached.mediaId), 200), { mediaId: attached.mediaId, status: 'attached' });
  assert.equal(storage.objects.size, 2);
  assert.ok([...storage.objects.keys()].every(key => key.startsWith('published/' + attached.mediaId + '/')));
});

test('failed publication stays retryable and failed pruning does not block other reservations', async t => {
  const { MediaStore } = await import('../dist/media/media.store.mjs');
  const storage = memoryBucket();
  const app = await launchRecords(t, { storage });
  const owner = await app.login('retry-owner');
  const { intent, complete } = mediaRequests(app, owner);
  const image = await jpeg();
  const { mediaId } = await json(await intent(image.length), 201);
  const expired = await json(await intent(image.length), 201);
  storage.objects.set('temporary/' + mediaId, image);
  storage.objects.set('temporary/' + expired.mediaId, image);

  const write = storage.writePublished;
  let partial;
  storage.writePublished = async (key, primaryImage) => {
    partial = key + '/image.jpg';
    storage.objects.set(partial, primaryImage);
    throw new ServiceUnavailableException('Failed to write second variant');
  };
  assert.equal((await complete(mediaId)).status, 503);
  assert.equal((await app.pool.query('SELECT status FROM media_assets WHERE id = $1', [mediaId])).rows[0].status, 'pending');
  storage.writePublished = write;
  await json(await complete(mediaId), 200);
  assert.equal(storage.objects.size, 5);
  const { rows: [asset] } = await app.pool.query('SELECT object_key FROM media_assets WHERE id = $1', [mediaId]);
  assert.notEqual(asset.object_key + '/image.jpg', partial);

  await json(await app.request('sightings', {
    method: 'POST', session: owner, headers: { 'idempotency-key': 'prune-partial-photos' },
    body: { mediaIds: [mediaId], speciesLabel: '벌', kind: 'observed', occurredAt: '2026-11-26T13:15:26.000Z' },
  }), 201);
  await app.pool.query("UPDATE media_assets SET expires_at = now() - interval '24 hours' - CASE WHEN id = $1 THEN interval '1 hour' ELSE interval '0 hours' END", [expired.mediaId]);

  const remove = storage.deleteMediaArtifacts;
  storage.deleteMediaArtifacts = async (id, keep) => {
    if (id === expired.mediaId) throw new Error('Simulated temporary storage outage');
    return remove(id, keep);
  };
  const media = new MediaStore(app.store.db, storage);
  await assert.rejects(media.pruneExpired());
  assert.equal(storage.objects.has(partial), false);
  assert.equal(storage.objects.has('temporary/' + expired.mediaId), true);
  storage.deleteMediaArtifacts = remove;
  assert.equal(await media.pruneExpired(), 1);
  assert.equal(storage.objects.size, 2);
});

test('private SeaweedFS serves signed PUT and GET with restricted CORS', { skip: !process.env.MEDIA_TEST_S3_URL }, async t => {
  const { createObjectStorage } = await import('../dist/media/object-storage.mjs');
  const endpoint = process.env.MEDIA_TEST_S3_URL;
  const config = {
    MEDIA_S3_ENDPOINT: endpoint,
    MEDIA_S3_BUCKET: process.env.MEDIA_TEST_S3_BUCKET ?? 'bugmap-media',
    MEDIA_S3_ACCESS_KEY: process.env.MEDIA_TEST_S3_ACCESS_KEY ?? 'bugmap-media-dev',
    MEDIA_S3_SECRET_KEY: process.env.MEDIA_TEST_S3_SECRET_KEY ?? 'bugmap-media-dev-secret',
  };
  const storage = createObjectStorage(config);
  const missingBucket = createObjectStorage({ ...config, MEDIA_S3_BUCKET: 'missing-' + randomUUID() });
  await assert.rejects(missingBucket.readTemporary(randomUUID(), 1), error => error.getStatus?.() === 503);
  const app = await launchRecords(t, { storage });
  const owner = await app.login('storage-owner');
  const viewer = await app.login('storage-viewer');
  const { intent, complete } = mediaRequests(app, owner);
  const image = await jpeg();
  const { mediaId, uploadUrl } = await json(await intent(image.length), 201);
  t.after(async () => storage.deleteMediaArtifacts(mediaId));
  assert.equal(new URL(uploadUrl).origin, new URL(endpoint).origin);
  assert.equal((await complete(mediaId)).status, 409);

  const preflight = origin => fetch(uploadUrl, {
    method: 'OPTIONS',
    headers: { origin, 'access-control-request-method': 'PUT', 'access-control-request-headers': 'content-type' },
  });
  const allowed = await preflight('http://localhost:8081');
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  assert.equal((await preflight('https://blocked.example')).headers.get('access-control-allow-origin'), null);

  const put = (url, bytes) => fetch(url, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: bytes });
  const unsigned = new URL(uploadUrl);
  unsigned.search = '';
  assert.ok([401, 403].includes((await put(unsigned, image)).status));
  assert.equal((await put(uploadUrl, image.subarray(0, -1))).status, 403);
  const wrongType = await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': 'image/png' }, body: image });
  assert.equal(wrongType.status, 403);
  const upload = await put(uploadUrl, image);
  assert.ok(upload.ok, await upload.text());
  await json(await complete(mediaId), 200);
  const { id } = await json(await app.request('sightings', {
    method: 'POST', session: owner, headers: { 'idempotency-key': 'storage' },
    body: {
      mediaIds: [mediaId], speciesLabel: '벌', kind: 'observed', occurredAt: '2026-11-26T13:15:26.000Z',
      location: { longitude: 127.01, latitude: 37.55 },
    },
  }), 201);
  const detail = await json(await app.request('sightings/' + id, { session: viewer }), 200);
  assert.equal(Object.hasOwn(detail, 'exactLocation'), false);
  const url = detail.photos[0].url;
  const read = await fetch(url);
  if (!read.ok) assert.fail(await read.text());
  const published = Buffer.from(await read.arrayBuffer());
  assert.equal((await sharp(published).metadata()).exif, undefined);
  const publishedWithoutSignature = new URL(url);
  publishedWithoutSignature.search = '';
  assert.ok([401, 403].includes((await fetch(publishedWithoutSignature)).status));
  assert.ok((await put(uploadUrl, Buffer.alloc(image.length))).ok);
  const after = Buffer.from(await (await fetch(url)).arrayBuffer());
  assert.deepEqual(after, published);
});
