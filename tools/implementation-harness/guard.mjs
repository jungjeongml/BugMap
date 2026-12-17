#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

const protectedFiles = new Set([
  'AGENTS.md',
  'package.json',
  'package-lock.json',
  'server/package.json',
  'server/package-lock.json',
  'server/tsconfig.json',
  'tsconfig.json',
  'metro.config.js',
  'compose.yaml',
  'server/test/auth.test.mjs',
  'server/test/record-entry.test.mjs',
  'server/test/my-page.acceptance.test.mjs',
  'server/test/my-page.browser.mjs',
  'src/features/records/mine/nicknameEdit.test.mjs',
  'tools/design-harness/browser.mjs',
  'tools/design-harness/test/fixtures.mjs',
  'tools/generate-records-api.mjs',
]);
const protectedDirectories = [
  '.github/',
  '.githooks/',
  'tools/implementation-harness/',
  'server/test/support/',
];

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function commit(ref) {
  return git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
}

function comparison(args) {
  if (args.length === 1 && args[0] === '--staged') {
    return ['--cached', commit('HEAD')];
  }
  if (args.length === 4 && args[0] === '--base' && args[2] === '--head') {
    const base = commit(args[1]);
    const head = commit(args[3]);
    return [git('merge-base', base, head).trim(), head];
  }
  throw new Error('Usage: guard.mjs --staged | --base <commit> --head <commit>');
}

// The installed hook pipes this file from origin/main into Node. Keep policy
// self-contained: never import or execute JS from a candidate checkout.
const routeFile = 'openapi/web-proxy.routes';
const specFile = 'openapi/bugmap.json';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const literal = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const cookies = new Map([
  ['webSession', '__Host-bugmap-session'],
  ['loopbackSession', 'bugmap-session'],
]);

function authenticated(operation, schemes) {
  const security = operation?.security;
  if (!Array.isArray(security)) return false;
  let hasCookie = false;
  for (const rule of security) {
    if (!rule || Object.keys(rule).length !== 1) return false;
    const [key] = Object.keys(rule);
    if (!Array.isArray(rule[key]) || rule[key].length) return false;
    const scheme = schemes?.[key];
    if (key === 'bearer') {
      if (scheme?.type !== 'http' || scheme.scheme !== 'bearer') return false;
    } else {
      if (!cookies.has(key) || scheme?.type !== 'apiKey' || scheme.in !== 'cookie'
          || scheme.name !== cookies.get(key)) return false;
      hasCookie = true;
    }
  }
  return hasCookie;
}

function segmentMatcher(segment, path, operation) {
  if (literal.test(segment)) return value => segment === value;
  const name = segment.slice(1, -1);
  const parameter = operation.parameters?.find(p => p.in === 'path' && p.name === name && p.required === true);
  if (parameter?.schema?.type === 'string') {
    if (/^\{(?:id|[a-z][a-zA-Z0-9]*Id)\}$/.test(segment) && parameter.schema.format === 'uuid')
      return value => uuid.test(value);
    if (segment === '{kind}' && path === '/v1/community/posts/mine/{kind}/{id}')
      return value => value === 'adoption' || value === 'free-post';
  }
  throw new Error('Invalid path parameter in ' + path);
}

export function compileProxyRoutes(source, spec, previous = '') {
  const routes = new Map();
  for (const line of source.split(/\r?\n/)) {
    if (!line) continue;
    const match = /^(GET|POST|PUT|PATCH|DELETE) (\/v1\/[a-zA-Z0-9{}\/-]+)$/.exec(line);
    if (!match || routes.has(line)) throw new Error('Invalid or duplicate route: ' + line);
    const [, method, path] = match;
    const parts = path.slice(1).split('/');
    if (!literal.test(parts[1]) || ['auth', 'admin', 'internal'].includes(parts[1]))
      throw new Error('Reserved route: ' + path);
    const operation = spec.paths?.[path]?.[method.toLowerCase()];
    if (!authenticated(operation, spec.components?.securitySchemes)) throw new Error('Missing authenticated OpenAPI operation: ' + line);
    const segments = parts.map(part => segmentMatcher(part, path, operation));
    routes.set(line, { method, segments });
  }
  if (!routes.size) throw new Error('Empty proxy route list');
  for (const line of previous.split(/\r?\n/)) {
    if (line && !routes.has(line)) throw new Error('Cannot remove or replace route: ' + line);
  }
  return (verb, pathname) => {
    if (typeof pathname !== 'string' || !pathname.startsWith('/v1/')) return false;
    const parts = pathname.slice(1).split('/');
    for (const { method, segments } of routes.values()) {
      if (method === verb && parts.length === segments.length && segments.every((test, i) => test(parts[i]))) return true;
    }
    return false;
  };
}

function blob(ref, path, optional = false) {
  const entry = ref ? git('ls-tree', ref, '--', path) : git('ls-files', '--stage', '--', path);
  if (!entry && optional) return '';
  const match = /^100644 (?:blob )?([0-9a-f]+)(?: 0)?\t/.exec(entry);
  if (!match) throw new Error('Expected a regular non-executable file: ' + path);
  return git('cat-file', 'blob', match[1]);
}

function main() {
  const diff = comparison(process.argv.slice(2));
  const [base, head] = diff[0] === '--cached' ? [diff[1], null] : diff;
  const changed = git('diff', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--name-only', '-z', ...diff, '--').split('\0');
  const violations = changed.filter(path => protectedFiles.has(path) ||
    protectedDirectories.some(directory => path.startsWith(directory)));
  if (changed.includes(routeFile) || changed.includes(specFile)) {
    try {
      compileProxyRoutes(blob(head, routeFile), JSON.parse(blob(head, specFile)), blob(base, routeFile, true));
    } catch (error) {
      console.error('Invalid web proxy configuration: ' + error.message);
      violations.push(routeFile);
    }
  }
  if (violations.length) {
    console.error('Protected verification paths changed. Review these changes in a separate verification-baseline update:');
    for (const path of violations.sort()) console.error(`  ${JSON.stringify(path)}`);
    process.exitCode = 1;
  } else {
    console.log('Protected verification paths unchanged.');
  }
}

// Also loaded by Metro as a library. Both the hook (stdin) and CI (file) run the CLI.
const entry = process.argv[1];
const cli = entry === '-' ? process.argv[2] === '--staged' : entry && realpathSync(entry) === import.meta.filename;
if (cli) try {
  main();
} catch (error) {
  console.error(`implementation guard: ${error.message}`);
  process.exitCode = 2;
}
