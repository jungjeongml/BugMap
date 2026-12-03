import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendPhotos, buildRecord, createDraft } from './recordDraft.ts';

const photo = id => ({ id, uri: id, mimeType: 'image/jpeg', byteSize: 10 });
const completed = { ...createDraft(), photos: [photo('a')], unknownName: true, kind: 'observed', date: '2026-11-23', time: '09:41' };

test('allows a completed record without location and preserves memo newlines', () => {
  const result = buildRecord({ ...completed, description: '잎 위\n오전' });
  assert.equal(result.speciesLabel, null);
  assert.equal(result.description, '잎 위\n오전');
  assert.equal(result.location, undefined);
  assert.equal(result.occurredAt, new Date(2026, 10, 23, 9, 41).toISOString());
  assert.ok(buildRecord({ ...completed, photos: ['a', 'b', 'c'].map(photo) }));
});

test('rejects invalid dates, missing types and photo counts outside 1 to 3', () => {
  for (const patch of [{ date: '2026-02-30' }, { time: '24:00' }, { kind: null }, { photos: [] }, { photos: ['a', 'b', 'c', 'd'].map(photo) }]) {
    assert.equal(buildRecord({ ...completed, ...patch }), null);
  }
});

test('overflow preserves picked photos', () => {
  const photos = ['a', 'b'].map(photo);
  assert.equal(appendPhotos(photos, ['c', 'd'].map(photo)), photos);
  assert.equal(appendPhotos(photos, [photo('c')]).length, 3);
});
