import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { json, launchRecords, recordsDatabase } from './support/records.mjs';

test('record migration preserves auth and enforces spatial and photo constraints', async t => {
  const { pool, schema } = await recordsDatabase(t);
  const tables = await pool.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = $1 AND tablename IN ('users', 'media_assets', 'sightings', 'sighting_photos', 'idempotency_requests')",
    [schema],
  );
  assert.equal(tables.rowCount, 5);
  const indexes = await pool.query("SELECT indexdef FROM pg_indexes WHERE schemaname = $1 AND indexname = 'ix_sightings_public_location'", [schema]);
  assert.match(indexes.rows[0].indexdef, /USING gist \(public_location\)/);
  const author = randomUUID();
  await pool.query('INSERT INTO users (id) VALUES ($1)', [author]);
  const insert = 'INSERT INTO sightings (author_id, kind, occurred_at) VALUES ($1, $2, now()) RETURNING id';
  const { rows: [sighting] } = await pool.query(insert, [author, 'observed']);
  await assert.rejects(pool.query(insert, [author, 'invalid']), { code: '23514' });
  await assert.rejects(pool.query('UPDATE sightings SET public_location = ST_SetSRID(ST_MakePoint(1, 2), 4326) WHERE id = $1', [sighting.id]), { code: '23514' });
  const { rows: [photo] } = await pool.query("INSERT INTO media_assets (owner_id, object_key, mime_type, byte_size, expires_at) VALUES ($1, 'test', 'image/jpeg', 1, now()) RETURNING id", [author]);
  await assert.rejects(pool.query('INSERT INTO sighting_photos VALUES ($1, $2, -1)', [sighting.id, photo.id]), { code: '23514' });
});

test('records authenticate Bearer and scoped cookies, and check browser write origins', async t => {
  const { login, request, store } = await launchRecords(t);
  const native = await login('native');
  const browser = await login('browser', true);
  await json(await request('sightings/mine', { session: native }), 200);
  const { items } = await json(await request('sightings/mine', { session: browser }), 200);
  assert.deepEqual(items, []);
  assert.equal((await request('sightings', {
    method: 'POST', session: browser, headers: { origin: 'https://other.example.test' }, body: {},
  })).status, 403);
  assert.equal((await request('sightings', {
    method: 'POST', headers: { cookie: browser.headers.cookie }, body: {},
  })).status, 403);
  assert.equal((await request('sightings/mine')).status, 401);
  await store.revoke(native.refreshToken);
  assert.equal((await request('sightings/mine', { session: native })).status, 401);
});

const storage = { signMediaRead: async (key, variant) => `https://storage.example/${key}/${variant}` };
const occurredAt = '2026-11-19T04:31:22.000Z';

async function seedPhoto(pool, owner, status = 'uploaded') {
  const id = randomUUID();
  const key = status === 'pending' ? `temporary/${id}` : `published/${id}/${randomUUID()}`;
  await pool.query(`
    INSERT INTO media_assets (id, owner_id, object_key, mime_type, byte_size, status, expires_at)
    VALUES ($1, $2, $3, 'image/jpeg', 100, $4, now() + interval '24 hours')`, [id, owner.userId, key, status]);
  return id;
}

test('record creation validates photo inputs and is atomic across retries and contention', async t => {
  const { login, pool, request } = await launchRecords(t, { storage });
  const owner = await login('observer');
  const stranger = await login('stranger');
  const photo = await seedPhoto(pool, owner);
  const foreign = await seedPhoto(pool, stranger);
  const pending = await seedPhoto(pool, owner, 'pending');
  const unexpected = { mediaIds: [photo], speciesLabel: '나비', kind: 'observed', occurredAt };
  function create(body, key = randomUUID()) {
    return request('sightings', { method: 'POST', session: owner, headers: { 'idempotency-key': key }, body });
  }
  for (const mediaIds of [[], [photo, photo, foreign, pending], [photo, photo], [foreign], [pending]]) {
    assert.equal((await create({ ...unexpected, mediaIds })).status, 400);
  }
  assert.equal((await create({ ...unexpected, mediaIds: [photo + '\n'] })).status, 400);
  assert.equal((await create({ ...unexpected, location: { longitude: -181, latitude: 0 } })).status, 400);
  assert.equal((await create(unexpected, '')).status, 400);
  const key = randomUUID();
  const retries = await Promise.all([create(unexpected, key), create(unexpected, key)]);
  const [first, replay] = await Promise.all(retries.map(response => json(response, 201)));
  assert.deepEqual(replay, first);
  assert.equal((await create({ ...unexpected, speciesLabel: '벌' }, key)).status, 409);
  assert.equal((await pool.query('SELECT id FROM sightings')).rowCount, 1);
  const another = { ...unexpected, mediaIds: [await seedPhoto(pool, owner)] };
  const conflicts = await Promise.all([create(another), create(another)]);
  assert.deepEqual(conflicts.map(response => response.status).sort(), [201, 409]);
  assert.equal((await pool.query('SELECT id FROM sightings')).rowCount, 2);
});

test('owners can see private records while dateline map pages only return public locations', async t => {
  const { login, pool, request } = await launchRecords(t, { storage });
  const owner = await login('observer');
  const viewer = await login('viewer');
  const exact = { longitude: 179.99999999999997, latitude: 37.5 };
  const ids = [];
  for (const location of [undefined, exact, { longitude: -179.9, latitude: 37.5 }]) {
    const photo = await seedPhoto(pool, owner);
    const result = await json(await request('sightings', {
      method: 'POST', session: owner, headers: { 'idempotency-key': randomUUID() },
      body: { mediaIds: [photo], speciesLabel: null, kind: 'collected', occurredAt, location, description: '첫 줄\n둘째 줄' },
    }), 201);
    ids.push(result.id);
  }
  const privateItem = await json(await request(`sightings/${ids[0]}`, { session: owner }), 200);
  assert.equal(privateItem.exactLocation, null);
  assert.equal(privateItem.publicLocation, null);
  assert.equal((await request(`sightings/${ids[0]}`, { session: viewer })).status, 404);
  assert.equal((await json(await request('sightings/mine', { session: viewer }), 200)).items.length, 0);
  const mine = await json(await request('sightings/mine', { session: owner }), 200);
  assert.ok(mine.items.some(item => item.id === ids[0] && item.publicLocation === null));
  const ownerDetail = await json(await request(`sightings/${ids[1]}`, { session: owner }), 200);
  assert.deepEqual(ownerDetail.exactLocation, exact);
  const detail = await json(await request(`sightings/${ids[1]}`, { session: viewer }), 200);
  assert.equal(Object.hasOwn(detail, 'exactLocation'), false);
  assert.notDeepEqual(detail.publicLocation, exact);
  assert.ok(detail.publicLocation.longitude <= 180);
  assert.equal(detail.occurredAt, occurredAt);
  assert.notEqual(detail.createdAt, occurredAt);
  assert.equal(detail.description, '첫 줄\n둘째 줄');
  assert.deepEqual(detail.author, { displayName: 'observer' });
  assert.match(detail.photos[0].url, /\/image$/);
  const mapPath = 'sightings?bbox=179,37,-179,38&limit=1';
  const first = await json(await request(mapPath, { session: viewer }), 200);
  const second = await json(await request(mapPath + '&cursor=' + first.nextCursor, { session: viewer }), 200);
  const mapped = [...first.items, ...second.items];
  assert.deepEqual(mapped.map(item => item.id), ids.slice(1).sort().reverse());
  assert.ok(mapped.every(item => item.publicLocation && !Object.hasOwn(item, 'exactLocation')));
  assert.equal(second.nextCursor, null);
  assert.equal((await request('sightings?bbox=1,2,3,91', { session: viewer })).status, 400);
});

test('my record pages count all active records by kind independently of the cursor', async t => {
  const { login, pool, request } = await launchRecords(t);
  const owner = await login('observer');
  const viewer = await login('viewer');
  const older = randomUUID();
  const newer = randomUUID();
  await pool.query(`
    INSERT INTO sightings (id, author_id, kind, occurred_at, deleted_at) VALUES
      ($1, $3, 'observed', '2026-11-01', NULL),
      ($2, $3, 'collected', '2026-11-02', NULL),
      (gen_random_uuid(), $3, 'collected', '2026-11-03', now()),
      (gen_random_uuid(), $4, 'observed', '2026-11-04', NULL)
  `, [older, newer, owner.userId, viewer.userId]);

  const first = await json(await request('sightings/mine?limit=1', { session: owner }), 200);
  assert.deepEqual(first.items.map(item => item.id), [newer]);
  assert.equal(first.items[0].publicLocation, null);
  assert.deepEqual(first.counts, { observation: 1, collection: 1 });
  const second = await json(await request(`sightings/mine?limit=1&cursor=${first.nextCursor}`, { session: owner }), 200);
  assert.deepEqual(second.items.map(item => item.id), [older]);
  assert.deepEqual(second.counts, first.counts);
  assert.equal(second.nextCursor, null);
  const empty = await login('empty');
  assert.deepEqual(await json(await request('sightings/mine', { session: empty }), 200), {
    items: [], nextCursor: null, counts: { observation: 0, collection: 0 },
  });
});

test('only the owner can add a missing location and retry the same coordinates', async t => {
  const { login, pool, request } = await launchRecords(t);
  const owner = await login('observer', true);
  const viewer = await login('viewer');
  const { rows: [{ id }] } = await pool.query(
    "INSERT INTO sightings (author_id, kind, occurred_at) VALUES ($1, 'observed', now()) RETURNING id",
    [owner.userId],
  );
  const exact = { longitude: 127.037, latitude: 37.544 };
  const path = `sightings/${id}/location`;
  const update = (session, body, headers) => request(path, { method: 'PATCH', session, body, headers });
  assert.equal((await update(viewer, exact)).status, 404);
  assert.equal((await update(owner, exact, { origin: 'https://other.example.test' })).status, 403);
  assert.equal((await update(owner, { ...exact, latitude: 91 })).status, 400);

  await Promise.all([update(owner, exact), update(owner, exact)].map(async response => {
    assert.deepEqual(await json(await response, 200), { id });
  }));
  assert.equal((await update(owner, { ...exact, latitude: 38 })).status, 409);
  const owned = await json(await request(`sightings/${id}`, { session: owner }), 200);
  const shared = await json(await request(`sightings/${id}`, { session: viewer }), 200);
  assert.deepEqual(owned.exactLocation, exact);
  assert.equal(Object.hasOwn(shared, 'exactLocation'), false);
  assert.ok(shared.publicLocation);
  assert.notDeepEqual(shared.publicLocation, exact);
  await pool.query('UPDATE sightings SET deleted_at = now() WHERE id = $1', [id]);
  assert.equal((await update(owner, exact)).status, 404);
});
