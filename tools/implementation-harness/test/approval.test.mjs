import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fillPipeline } from '../../design-harness/test/fixtures.mjs';

const design = fileURLToPath(new URL('../../design-harness/bin/design-harness', import.meta.url));
const implementation = fileURLToPath(new URL('../cli.mjs', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'implementation-gate-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const base = join(root, 'work/demo');
  const run = (...args) => spawnSync(process.execPath, [args[0].startsWith('implementation-') ? implementation : design,
    ...args, '--root', root, '--project', 'demo'], { encoding: 'utf8' });
  const success = (...args) => {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const failure = (pattern, ...args) => {
    const result = run(...args);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, pattern);
  };
  fillPipeline(base);
  for (const stage of ['1', '4', '5', '7']) success('approve', stage, '--by', 'fixture');
  success('handoff', '--force');
  const evidence = (override = {}) => {
    const data = {
      source: 'cursor-talk-to-figma', channel: 'test123', observedAt: new Date().toISOString(),
      fileKey: 'DemoFile', documentName: 'Demo', pageId: '0:1', pageName: 'Page 1',
      frames: [{ nodeId: '1:1', name: 'Map', sha256: 'a'.repeat(64) }], ...override,
    };
    writeFileSync(join(base, 'observation.json'), JSON.stringify(data));
  };
  const request = () => JSON.parse(success('implementation-request', '--channel', 'test123', '--scope', 'My records', '--evidence', 'observation.json', '--json'));
  return { base, success, failure, evidence, request };
}

test('implementation requires handoff approval, a separate user approval and a fresh matching observation', t => {
  const f = fixture(t);
  f.evidence();
  const request = ['implementation-request', '--channel', 'test123', '--scope', 'My records', '--evidence', 'observation.json'];
  f.failure(/handoff/i, ...request);
  f.success('approve', '8', '--by', 'fixture');
  const { id } = f.request();
  const check = ['implementation-check', '--request', id, '--channel', 'test123', '--evidence', 'observation.json'];
  f.failure(/approval/i, ...check);
  f.success('implementation-approve', '--request', id, '--by', 'fixture');
  f.failure(/Refusing to overwrite/i, 'implementation-approve', '--request', id, '--by', 'fixture');
  f.failure(/after approval/i, ...check);
  f.evidence();
  assert.equal(JSON.parse(f.success(...check, '--json')).status, 'ready');
  f.evidence({ frames: [{ nodeId: '1:1', name: 'Map', sha256: 'b'.repeat(64) }] });
  f.failure(/changed/i, ...check);
  f.evidence();
  writeFileSync(join(f.base, '08-handoff/HANDOFF.md'), 'changed');
  f.failure(/handoff/i, ...check);
});

test('implementation rejects offline, wrong-channel, wrong-target, and stale observations', t => {
  const f = fixture(t);
  f.success('approve', '8', '--by', 'fixture');
  const request = ['implementation-request', '--channel', 'test123', '--scope', 'My records', '--evidence', 'observation.json'];
  for (const [changes, message] of [
    [{ source: 'stored-capture' }, /Cursor/],
    [{ channel: 'wrong' }, /channel/],
    [{ fileKey: 'wrong' }, /target/],
    [{ pageId: '9:9' }, /target/],
    [{ observedAt: '2020-01-01T00:00:00.000Z' }, /fresh/],
    [{ frames: [{ nodeId: '9:9', name: 'Other', sha256: 'a'.repeat(64) }] }, /mapped/],
  ]) {
    f.evidence(changes);
    f.failure(message, ...request);
  }
});
