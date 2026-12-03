#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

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

try {
  const changed = git('diff', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--name-only', '-z', ...comparison(process.argv.slice(2)), '--').split('\0');
  const violations = changed.filter(path => protectedFiles.has(path) ||
    protectedDirectories.some(directory => path.startsWith(directory)));
  if (violations.length) {
    console.error('Protected verification paths changed. Review these changes in a separate verification-baseline update:');
    for (const path of violations.sort()) console.error(`  ${JSON.stringify(path)}`);
    process.exitCode = 1;
  } else {
    console.log('Protected verification paths unchanged.');
  }
} catch (error) {
  console.error(`implementation guard: ${error.message}`);
  process.exitCode = 2;
}
