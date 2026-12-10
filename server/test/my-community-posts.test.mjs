import assert from 'node:assert/strict';
import { test } from 'node:test';
import { json, launchRecords } from './support/records.mjs';

test('my community posts require authentication and only page through the author’s active posts', async t => {
  const { pool, login, request } = await launchRecords(t);
  const path = 'community/posts/mine';
  assert.equal((await request(path)).status, 401);

  const owner = await login('숲길기록자', true);
  const other = await login('다른작성자');
  const sharedId = '00000000-0000-4000-8000-000000000001';
  await pool.query(`
    INSERT INTO free_posts (id, author_id, title, body, created_at, updated_at, deleted_at) VALUES
      ($1, $2, '자유 글', '본문', '2026-12-02', now(), NULL),
      (gen_random_uuid(), $2, '삭제됨', '', '2026-12-03', now(), now()),
      (gen_random_uuid(), $3, '다른 글', '', '2026-12-04', now(), NULL)
  `, [sharedId, owner.userId, other.userId]);
  await pool.query(`
    INSERT INTO adoption_listings (id, author_id, title, description, region_label, listing_type, price_krw, status, created_at, updated_at)
    VALUES ($1, $2, '분양 글', '분양 안내', '수원', 'free', 0, 'reserved', '2026-12-02', now())
  `, [sharedId, owner.userId]);

  const first = await json(await request(path + '?limit=1', { session: owner }), 200);
  assert.equal(first.total, 2);
  assert.deepEqual(first.items.map(({ id, kind, title }) => ({ id, kind, title })), [{ id: sharedId, kind: 'free-post', title: '자유 글' }]);
  assert.ok(first.nextCursor);
  const second = await json(await request(path + '?limit=1&cursor=' + first.nextCursor, { session: owner }), 200);
  assert.equal(second.total, 2);
  assert.equal(second.items[0].kind, 'adoption');
  assert.equal(second.items[0].status, 'reserved');
  assert.equal(second.nextCursor, null);
  assert.equal((await request(path + '?cursor=invalid', { session: owner })).status, 400);

  const detail = await json(await request(path + '/adoption/' + sharedId, { session: owner }), 200);
  assert.equal(detail.body, '분양 안내');
  assert.equal(detail.regionLabel, '수원');
  assert.equal((await request(path + '/adoption/' + sharedId, { session: other })).status, 404);
  assert.equal((await request(path + '/unknown/' + sharedId, { session: owner })).status, 400);
});
