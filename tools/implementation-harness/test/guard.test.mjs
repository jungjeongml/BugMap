import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const guard = fileURLToPath(new URL('../guard.mjs', import.meta.url));
const installer = fileURLToPath(new URL('../install-hook.mjs', import.meta.url));
const protectedTest = 'server/test/record-entry.test.mjs';

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'bugmap-implementation-guard-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const put = (path, content = path) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), content);
  };
  const run = (...args) => spawnSync(process.execPath, [guard, ...args], { cwd, encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.test');
  put(protectedTest);
  put('server/test/support/records.mjs');
  put('package.json');
  put('.github/workflows/implementation.yml');
  git('add', '.');
  git('commit', '-qm', 'Approved test baseline');
  return { cwd, git, put, run };
}

test('ordinary implementation and new unit tests can be staged', t => {
  const r = repository(t);
  r.put('src/features/my/screen.tsx');
  r.put('src/features/my/screen.test.mjs');
  r.git('add', '.');
  const result = r.run('--staged');
  assert.equal(result.status, 0, result.stderr);
});

test('staged edits cannot change protected tests or their execution', t => {
  const r = repository(t);
  for (const path of [protectedTest, 'server/test/support/records.mjs', 'package.json', '.github/workflows/implementation.yml']) {
    r.put(path, 'skip verification');
  }
  r.git('add', '.');
  const result = r.run('--staged');
  assert.equal(result.status, 1, result.stderr);
  for (const path of [protectedTest, 'server/test/support/records.mjs', 'package.json', '.github/workflows/implementation.yml']) {
    assert.ok(result.stderr.includes(path), result.stderr);
  }
});

test('the base to candidate comparison detects moved files and changed guard code', t => {
  const r = repository(t);
  const base = r.git('rev-parse', 'HEAD');
  r.git('mv', protectedTest, 'server/test/renamed.test.mjs');
  r.put('tools/implementation-harness/guard.mjs', 'process.exit(0);');
  r.git('add', '.');
  r.git('commit', '-qm', 'Change verification');
  const result = r.run('--base', base, '--head', 'HEAD');
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(protectedTest), result.stderr);
  assert.ok(result.stderr.includes('tools/implementation-harness/guard.mjs'), result.stderr);
});

test('an absent or ambiguous reference fails closed', t => {
  const r = repository(t);
  assert.equal(r.run('--base', 'missing', '--head', 'HEAD').status, 2);
  assert.equal(r.run('--staged', '--head', 'HEAD').status, 2);
});

test('installed Git hook rejects a protected commit even when the worktree launcher is bypassed', t => {
  const r = repository(t);
  execFileSync(process.execPath, [installer], { cwd: r.cwd });
  r.put('.githooks/pre-commit', '#!/bin/sh\nexit 0\n');
  r.put('src/features/my/screen.tsx');
  r.git('add', 'src/features/my/screen.tsx');
  r.git('commit', '-qm', 'Implement feature');
  r.put(protectedTest, 'drop the assertion');
  r.git('add', protectedTest);
  const result = spawnSync('git', ['commit', '-qm', 'Weaken verification'], { cwd: r.cwd, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(protectedTest), result.stderr);
});
