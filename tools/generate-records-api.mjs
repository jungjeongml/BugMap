import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const spec = join(root, 'openapi/bugmap.json');
const sdk = join(root, 'src/api/generated');
const temporary = process.argv.includes('--check') ? mkdtempSync(join(tmpdir(), 'bugmap-openapi-')) : null;
const outputSpec = temporary ? join(temporary, 'openapi.json') : spec;
const outputSdk = temporary ? join(temporary, 'sdk') : sdk;

function tree(path) {
  const files = readdirSync(path, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile());
  return Object.fromEntries(files.map(entry => {
    const name = join(entry.parentPath, entry.name);
    return [relative(path, name), readFileSync(name, 'utf8')];
  }).sort(([first], [second]) => first.localeCompare(second)));
}

try {
  mkdirSync(dirname(outputSpec), { recursive: true });
  execFileSync('npm', ['--prefix', 'server', 'run', '--silent', 'api:export', '--', outputSpec], { cwd: root, stdio: 'inherit' });
  execFileSync('npm', ['exec', '--no', '--', 'openapi-ts', '--input', outputSpec, '--output', outputSdk], { cwd: root, stdio: 'inherit' });
  if (temporary && (readFileSync(spec, 'utf8') !== readFileSync(outputSpec, 'utf8') || JSON.stringify(tree(sdk)) !== JSON.stringify(tree(outputSdk)))) {
    throw new Error('Records API artifacts are outdated. Run npm run api:generate.');
  }
} finally {
  if (temporary) rmSync(temporary, { recursive: true, force: true });
}
