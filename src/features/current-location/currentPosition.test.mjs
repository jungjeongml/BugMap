import assert from 'node:assert/strict';
import test from 'node:test';
import { requestBrowserPosition, requestCurrentPosition } from './currentPosition.ts';

test('requests foreground permission before reading the device position', async () => {
  let permissionRequested = false;
  const result = await requestCurrentPosition(async () => {
    permissionRequested = true;
    return { granted: true };
  }, async () => {
    assert.equal(permissionRequested, true);
    return { coords: { longitude: 127.039, latitude: 37.5425, accuracy: 10 } };
  });
  assert.deepEqual(result, { longitude: 127.039, latitude: 37.5425 });
});

test('distinguishes denied permission from a failed position lookup', async () => {
  let attempts = 0;
  const unavailable = async () => { attempts += 1; throw new Error('unavailable'); };
  assert.equal(await requestCurrentPosition(async () => ({ granted: false }), unavailable), 'denied');
  assert.equal(attempts, 0);
  assert.equal(await requestCurrentPosition(async () => ({ granted: true }), unavailable), 'unavailable');
  assert.equal(attempts, 1);
});

test('a web GPS press requests a fresh position with a bounded lookup', async () => {
  const result = await requestBrowserPosition({ getCurrentPosition(success, _error, options) {
    assert.equal(options.maximumAge, 0);
    assert.equal(options.timeout, 15_000);
    success({ coords: { longitude: 127.039, latitude: 37.5425 } });
  } });
  assert.deepEqual(result, { longitude: 127.039, latitude: 37.5425 });
});

test('web location denial and timeout yield distinct results', async () => {
  for (const [code, result] of [[1, 'denied'], [2, 'unavailable'], [3, 'unavailable']]) {
    assert.equal(await requestBrowserPosition({ getCurrentPosition(_success, error) { error({ code }); } }), result);
  }
  assert.equal(await requestBrowserPosition(undefined), 'unavailable');
});
