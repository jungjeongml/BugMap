import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const source = new URL('./guard.mjs', import.meta.url);
const launcher = new URL('../../.githooks/pre-commit', import.meta.url);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

try {
  try {
    git('config', '--get', 'core.hooksPath');
    throw new Error('A custom Git hooks path is already configured. Integrate the guard with the existing hook.');
  } catch (error) {
    if (error.status !== 1) throw error;
  }
  const directory = resolve(git('rev-parse', '--git-path', 'hooks'));
  const hook = join(directory, 'pre-commit');
  const bootstrapGuard = join(directory, 'bugmap-implementation-guard.mjs');
  const program = readFileSync(launcher);
  const guard = readFileSync(source);
  if (existsSync(hook) && !readFileSync(hook).equals(program)) {
    throw new Error('An existing pre-commit hook is present. Integrate the guard with that hook.');
  }
  if (existsSync(bootstrapGuard) && !readFileSync(bootstrapGuard).equals(guard)) {
    throw new Error('A previously installed bootstrap guard is present. Review it before reinstalling.');
  }
  mkdirSync(directory, { recursive: true });
  if (!existsSync(bootstrapGuard)) writeFileSync(bootstrapGuard, guard, { flag: 'wx' });
  if (!existsSync(hook)) writeFileSync(hook, program, { flag: 'wx', mode: 0o755 });
  console.log(`Implementation pre-commit hook installed at ${hook}.`);
} catch (error) {
  console.error(`implementation hook: ${error.message}`);
  process.exitCode = 2;
}
