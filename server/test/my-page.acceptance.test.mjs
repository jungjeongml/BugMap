import assert from 'node:assert/strict';
import { test } from 'node:test';
import { json, launchRecords } from './support/records.mjs';

test('a signed-in web user sees their record counts and the saved nickname after reloading the session', async t => {
  const { login, pool, request } = await launchRecords(t);
  const owner = await login('관찰자', true);
  const other = await login('다른계정', true);
  await pool.query(`
    INSERT INTO sightings (author_id, kind, occurred_at, deleted_at) VALUES
      ($1, 'observed', '2026-11-01', NULL),
      ($1, 'collected', '2026-11-02', NULL),
      ($1, 'collected', '2026-11-03', now()),
      ($2, 'collected', '2026-11-04', NULL)
  `, [owner.userId, other.userId]);

  const page = await json(await request('sightings/mine?limit=1', { session: owner }), 200);
  assert.equal(page.items[0].kind, 'collected');
  assert.deepEqual(page.counts, { observation: 1, collection: 1 });

  const displayName = '숲길산책자';
  const profile = { userId: owner.userId, displayName };
  const updated = await json(await request('auth/web/nickname/edit', {
    method: 'POST', session: owner, body: profile,
  }), 200);
  assert.deepEqual(updated, profile);
  assert.deepEqual(await json(await request('auth/web/session', { session: owner }), 200), profile);
});
