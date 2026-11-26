import assert from 'node:assert/strict';
import { test } from 'node:test';
import { submitRecord } from './submitRecord.ts';

const input = { speciesLabel: null, kind: 'observed', occurredAt: '2026-11-24T00:00:00.000Z', description: '' };
const photos = [{ id: 'local', uri: 'file://example', mimeType: 'image/jpeg', byteSize: 20 }];

test('replays the exact create body and key after an unknown result even when the upload expires', async () => {
  let now = 0;
  let uploads = 0;
  const creates = [];
  const attempt = { photos: new Map() };
  const dependencies = {
    now: () => now, key: () => `key-${uploads}`,
    upload: async () => ({ mediaId: `uploaded-${++uploads}`, expiresAt: 10 }),
    create: async (body, key) => {
      creates.push({ body, key });
      if (creates.length === 1) throw new Error('network response lost');
      return { id: 'existing' };
    },
  };
  await assert.rejects(submitRecord(input, photos, attempt, dependencies), /response lost/);
  now = 20;
  assert.equal(await submitRecord(input, photos, attempt, dependencies), 'existing');
  assert.deepEqual(creates[0], creates[1]);
  assert.equal(uploads, 1);
});

test('uploads again only after the previous create confirms the expired photo is unavailable', async () => {
  let now = 0;
  let uploads = 0;
  const creates = [];
  const attempt = { photos: new Map() };
  const dependencies = {
    now: () => now, key: () => `key-${uploads}`,
    upload: async () => ({ mediaId: `uploaded-${++uploads}`, expiresAt: now + 10 }),
    create: async (body, key) => {
      creates.push({ body, key });
      if (creates.length === 1) throw new Error('network response lost');
      return creates.length === 2 ? { unavailable: true } : { id: 'new' };
    },
  };
  await assert.rejects(submitRecord(input, photos, attempt, dependencies), /response lost/);
  now = 20;
  assert.equal(await submitRecord(input, photos, attempt, dependencies), 'new');
  assert.equal(uploads, 2);
  assert.deepEqual(creates[0], creates[1]);
  assert.notEqual(creates[1].key, creates[2].key);
});

test('an ambiguous prior save cannot be replaced by an edited draft', async () => {
  const attempt = { photos: new Map() };
  let requests = 0;
  const deps = {
    now: () => 0, key: () => 'original', upload: async () => ({ mediaId: 'uploaded', expiresAt: 10 }),
    create: async () => { requests += 1; if (requests === 1) throw new Error('network response lost'); return { id: 'existing' }; },
  };
  await assert.rejects(submitRecord(input, photos, attempt, deps), /response lost/);
  await assert.rejects(submitRecord({ ...input, description: '수정한 메모' }, photos, attempt, deps), /previous record save/);
  assert.equal(requests, 1);
  assert.equal(await submitRecord(input, photos, attempt, deps), 'existing');
});

test('a rejected replay preserves an ambiguous submission until it can be resolved', async () => {
  const requests = [];
  const attempt = { photos: new Map() };
  const deps = {
    now: () => 0, key: () => `key-${requests.length}`,
    upload: async () => ({ mediaId: 'uploaded', expiresAt: 10 }),
    create: async (body, key) => {
      requests.push({ body, key });
      if (requests.length === 1) throw new Error('response lost');
      if (requests.length === 2) return { rejected: new Error('unauthorized') };
      return { id: 'existing' };
    },
  };
  await assert.rejects(submitRecord(input, photos, attempt, deps), /response lost/);
  await assert.rejects(submitRecord(input, photos, attempt, deps), /unauthorized/);
  await assert.rejects(submitRecord({ ...input, description: '수정한 메모' }, photos, attempt, deps), /previous record save/);
  assert.equal(await submitRecord(input, photos, attempt, deps), 'existing');
  assert.deepEqual(requests, Array(3).fill(requests[0]));
});

test('editing after a definitive rejection uses a new key and reuses an unexpired photo', async () => {
  let uploads = 0;
  let keys = 0;
  const creates = [];
  const attempt = { photos: new Map() };
  const deps = {
    now: () => 0, key: () => `key-${++keys}`,
    upload: async () => ({ mediaId: `uploaded-${++uploads}`, expiresAt: 10 }),
    create: async (body, key) => {
      creates.push({ body, key });
      if (creates.length === 1) return { rejected: new Error('invalid record') };
      return { id: 'new' };
    },
  };
  await assert.rejects(submitRecord(input, photos, attempt, deps), /invalid record/);
  assert.equal(await submitRecord({ ...input, description: '수정한 메모' }, photos, attempt, deps), 'new');
  assert.equal(uploads, 1);
  assert.notEqual(creates[0].key, creates[1].key);
  assert.deepEqual(creates[0].body.mediaIds, creates[1].body.mediaIds);
});
