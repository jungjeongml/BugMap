import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectViewport, mapBounds } from './recordViewport.ts';

test('collects every page before accepting a viewport and preserves separate records', async () => {
  const pages = [{ items: [{ id: 'a' }], nextCursor: 'second' }, { items: [{ id: 'b' }], nextCursor: null }];
  const calls = [];
  const result = await collectViewport(async cursor => { calls.push(cursor); return pages.shift(); }, new AbortController().signal);
  assert.deepEqual(calls, [undefined, 'second']);
  assert.deepEqual(result, { kind: 'ready', items: [{ id: 'a' }, { id: 'b' }] });
});

test('rejects an incomplete, aborted or overfull result', async () => {
  const controller = new AbortController();
  await assert.rejects(collectViewport(async () => { controller.abort(); return { items: [{ id: 'a' }], nextCursor: null }; }, controller.signal), { name: 'AbortError' });
  await assert.rejects(collectViewport(async cursor => { if (cursor) throw new Error('offline'); return { items: [{ id: 'a' }], nextCursor: 'two' }; }, new AbortController().signal), /offline/);
  assert.deepEqual(await collectViewport(async () => ({ items: Array.from({ length: 1001 }, (_, index) => ({ id: String(index) })), nextCursor: null }), new AbortController().signal), { kind: 'limit' });
});

test('normalizes world copies and dates across the antimeridian', () => {
  assert.deepEqual(mapBounds(170, -15, 191, 20), [170, -15, -169, 20]);
  assert.deepEqual(mapBounds(-400, -90, 400, 90), [-180, -90, 180, 90]);
});
