import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

const manifest = 'openapi/web-proxy.routes';
const spec = 'openapi/bugmap.json';
const authenticated = { security: [{ webSession: [] }] };
const contract = JSON.stringify({ components: { securitySchemes: {
  webSession: { type: 'apiKey', in: 'cookie', name: '__Host-bugmap-session' },
} }, paths: {
  '/v1/posts': { get: authenticated, post: authenticated },
  '/v1/posts/{id}': { get: { ...authenticated, parameters: [
    { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
  ] } },
  '/v1/auth/web/session': { get: authenticated },
  '/v1/public': { get: { security: [{}] } },
} });

function routeRepo(t) {
  const r = repository(t);
  r.put(manifest, 'GET /v1/posts\n');
  r.put(spec, contract);
  r.git('add', '.');
  r.git('commit', '-qm', 'Proxy baseline');
  return r;
}

test('only staged authenticated additions are allowed, including the stdin hook', t => {
  const r = routeRepo(t);
  r.put(manifest, 'GET /v1/posts\nGET /v1/posts/{id}\n');
  r.git('add', manifest);
  r.put(manifest, 'DELETE /v1/auth/web/session');
  const result = r.run('--staged');
  assert.equal(result.status, 0, result.stderr);
  const hook = spawnSync(process.execPath, ['--input-type=module', '-', '--staged'], {
    cwd: r.cwd, input: readFileSync(guard), encoding: 'utf8',
  });
  assert.equal(hook.status, 0, hook.stderr);
  assert.match(hook.stdout, /unchanged/);
  const base = r.git('rev-parse', 'HEAD');
  r.git('commit', '-qm', 'Add authenticated route');
  assert.equal(r.run('--base', base, '--head', 'HEAD').status, 0);
  r.git('add', manifest);
  r.put(manifest, 'GET /v1/posts\n');
  assert.equal(r.run('--staged').status, 1);
});

test('base guard rejects removals, method replacements and changes to protected implementation', t => {
  const r = routeRepo(t);
  const base = r.git('rev-parse', 'HEAD');
  r.put(manifest, 'POST /v1/posts\n');
  r.git('add', manifest);
  r.git('commit', '-qm', 'Replace a method');
  assert.equal(r.run('--base', base, '--head', 'HEAD').status, 1);
  r.git('rm', manifest);
  assert.equal(r.run('--staged').status, 1);
  r.put(manifest, 'POST /v1/posts\nGET /v1/posts\n');
  r.git('add', manifest);
  assert.equal(r.run('--staged').status, 0);
  r.put('metro.config.js', 'change upstream');
  r.git('add', 'metro.config.js');
  assert.equal(r.run('--staged').status, 1);
});

test('route syntax, auth namespace, contract and Git file modes fail closed', t => {
  const r = routeRepo(t);
  for (const line of ['GET /v1/posts', 'GET /v1/auth/web/session', 'GET /v1/public', 'GET /v1/private',
    'GET /v1/posts/*', 'GET /v1/posts/../auth', 'GET /v1/posts%2f', 'GET //example.org', 'GET /v1/posts?q=1',
    'CONNECT /v1/posts', 'POST /v1/posts/{id}', 'GET /v1/posts/{slug}', 'GET /v1/posts # comment']) {
    r.put(manifest, 'GET /v1/posts\n' + line + '\n');
    r.git('add', manifest);
    assert.equal(r.run('--staged').status, 1, line);
  }
  r.put(manifest, 'GET /v1/posts\n');
  r.put(spec, JSON.stringify({ paths: {} }));
  r.git('add', '.');
  assert.equal(r.run('--staged').status, 1);
  r.put(spec, contract.replace('cookie', 'header'));
  r.git('add', spec);
  assert.equal(r.run('--staged').status, 1);
  r.put(spec, contract);
  r.git('add', spec);
  r.git('update-index', '--chmod=+x', manifest);
  assert.equal(r.run('--staged').status, 1);
});
