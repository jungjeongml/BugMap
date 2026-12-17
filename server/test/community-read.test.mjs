import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launchRecords, json } from './support/records.mjs';

test('authenticated boards paginate tied timestamps, search literal text and isolate comments', async t => {
  const { pool, login, request } = await launchRecords(t);
  const writer = await login('기록자');
  const session = await login('관찰자', true);
  const get = (path, code = 200) => request(path, { session }).then(res => json(res, code));
  await json(await request('posts'), 401);
  const { rows } = await pool.query(`INSERT INTO free_posts(author_id,title,body,updated_at)
    VALUES ($1,'진딧물','나비 10%',now()),($1,'나비','먹이',now()) RETURNING id`, [writer.userId]);
  const id = rows[0].id;
  await pool.query(`INSERT INTO free_post_comments(post_id,author_id,body,deleted_at)
    VALUES ($1,$2,'첫 댓글',NULL),($1,$2,'삭제한 댓글',now())`, [id,session.userId]);
  const first = await get('posts?q=나비&limit=1');
  const second = await get('posts?q=나비&limit=1&cursor=' + first.nextCursor);
  assert.notEqual(first.items[0].id, second.items[0].id);
  assert.equal(second.nextCursor, null);
  assert.deepEqual((await get('posts?q=%25')).items.map(x => x.id), [id]);
  const post = await get('posts/' + id);
  assert.equal(post.authorName, '기록자');
  assert.equal(post.commentCount, 1);
  assert.deepEqual((await get('posts/' + id + '/comments')).items.map(x => x.body), ['첫 댓글']);
  await get('community/posts/mine/free-post/' + id, 404);
  await get('posts?cursor=bad', 400);
  await get('posts?limit=0', 400);
  await pool.query('UPDATE free_posts SET deleted_at=now() WHERE id=$1', [id]);
  await get('posts/' + id, 404);
  await get('posts/' + id + '/comments', 404);
  assert.equal((await get('posts')).items.length, 1);
});

test('adoption filters intersect and only attached listing photos owned by the author are signed', async t => {
  const storage = { signMediaRead: async (key, variant) => 'https://media.test/' + variant + '/' + key };
  const { pool, login, request } = await launchRecords(t, { storage });
  const writer = await login('사육자');
  const session = await login('방문자');
  const get = (path, code = 200) => request(path, { session }).then(res => json(res, code));
  await json(await request('adoptions'), 401);
  const { rows: [{ id }] } = await pool.query(`INSERT INTO adoption_listings
    (author_id,title,species_label,description,region_label,listing_type,price_krw,status,updated_at)
    VALUES ($1,'새 집','장수풍뎅이','비공개검색어','서울 마포구','paid',15000,'reserved',now()),
           ($1,'다른 집','장수풍뎅이','내용','부산','free',0,'available',now()) RETURNING id`, [writer.userId]);
  for (const [i, owner] of [writer, session, writer].entries()) {
    await pool.query(`WITH photo AS (INSERT INTO media_assets(owner_id,object_key,mime_type,byte_size,status,expires_at)
      VALUES ($1,$2,'image/png',100,$3,now()) RETURNING id)
      INSERT INTO adoption_photos(listing_id,media_asset_id,sort_order) SELECT $4,id,$5 FROM photo`,
      [owner.userId, 'photo' + i, i === 2 ? 'pending' : 'attached', id, i]);
  }
  // Expired upload reservations are cleaned without removing the attached published variant.
  await pool.query("UPDATE media_assets SET cleaned_at=now() WHERE object_key='photo0'");
  const page = await get('adoptions?q=장수&listingType=paid&status=reserved&region=마포');
  assert.deepEqual(page.items.map(p => p.id), [id]);
  assert.deepEqual(page.items[0].photoUrls, ['https://media.test/thumbnail/photo0']);
  assert.deepEqual((await get('adoptions/' + id)).photoUrls, ['https://media.test/image/photo0']);
  assert.equal((await get('adoptions?q=비공개검색어')).items.length, 0);
  await get('adoptions?status=bad', 400);
  await get('adoptions?listingType=paid&listingType=free', 400);
  await pool.query('UPDATE adoption_listings SET deleted_at=now() WHERE id=$1', [id]);
  await get('adoptions/' + id, 404);
});
