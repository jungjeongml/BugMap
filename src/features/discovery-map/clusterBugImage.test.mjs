import assert from 'node:assert/strict';
import test from 'node:test';
import { clusterBugImages } from './clusterBugImage.ts';

test('supplies the cluster icons and matching spacer as image source objects for the iOS Mapbox loader', () => {
  assert.deepEqual(Object.keys(clusterBugImages).sort(), ['bugmap-cluster-bug', 'bugmap-cluster-bug-selected', 'bugmap-record-count-spacer']);
  for (const source of Object.values(clusterBugImages)) {
    assert.equal(typeof source, 'object');
    assert.deepEqual([source.width, source.height, source.scale], [16, 16, 2]);
    const png = Buffer.from(source.uri.split(',')[1], 'base64');
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [32, 32]);
  }
  assert.notEqual(clusterBugImages['bugmap-cluster-bug'].uri, clusterBugImages['bugmap-cluster-bug-selected'].uri);
});
