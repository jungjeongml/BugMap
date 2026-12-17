import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { projectPath } from '../design-harness/harness.mjs';
import { read, safeStat, sha256 } from '../design-harness/io.mjs';

const git = (cwd,...args) => execFileSync('git',['--no-replace-objects',...args],{
  cwd, encoding:'utf8', stdio:['ignore','pipe','ignore'], maxBuffer:16*1024*1024,
});

// Only the repository operator selects the commit. Never accept paths from a job.
export function findOriginal(repository, project) {
  const pin = git(repository,'config','--local','--no-includes','--get-all',
    'factory.'+project+'.designOriginal').trimEnd();
  if (!/^[0-9a-f]{40}$/.test(pin)) throw Error('missing pin');
  const matches = git(repository,'worktree','list','--porcelain','-z').split('\0\0')
    .map(row=>row.split('\0')).filter(row=>row.includes('HEAD '+pin) && row.includes('detached'));
  if (matches.length !== 1) throw Error('ambiguous original');
  const path = matches[0][0].slice('worktree '.length);
  const common = cwd => git(cwd,'rev-parse','--path-format=absolute','--git-common-dir');
  if (!safeStat(path)?.isDirectory() || path === realpathSync(repository) ||
      common(path) !== common(repository) || git(path,'rev-parse','HEAD').trim() !== pin ||
      git(path,'rev-parse','--show-toplevel').trimEnd() !== path) throw Error('invalid worktree');
  return {base:projectPath(path,project),pin};
}

function inventory(base) {
  const paths = [];
  function visit(dir) {
    for (const name of readdirSync(join(base,dir))) {
      const path = dir ? dir+'/'+name : name;
      if (name === '.DS_Store' || path === 'control/implementation' || path === 'implementation' ||
          path === 'PUBLICATION.md' || path === 'README.md') continue;
      const stat = safeStat(join(base,path));
      if (stat.isDirectory()) visit(path);
      else if (stat.isFile()) paths.push(path);
      else throw Error('invalid design file');
    }
  }
  if (!safeStat(base)?.isDirectory()) throw Error('missing project');
  visit('');
  return paths.sort();
}

function publishedCopy(path, original, published, base) {
  if (original.equals(published)) return true;
  const text = original.toString('utf8');
  if (path === 'control/figma.json') {
    const config = JSON.parse(text);
    delete config.channel;
    return isDeepStrictEqual(config,JSON.parse(published));
  }
  if (path === '07-validation/figma-lint.json') {
    const lint = JSON.parse(text);
    for (const input of ['control/figma.json','06-figma/nodes.json']) {
      lint.inputs[input] = sha256(read(base,input));
    }
    return isDeepStrictEqual(lint,JSON.parse(published));
  }
  let redacted;
  if (['06-figma/change-log.md','control/flow.md','control/decisions.md'].includes(path)) {
    redacted = text.replace(/(채널(?:은)? `?)[A-Za-z0-9_-]+/g,'$1[redacted]');
  } else if (path === '06-figma/nodes.json' || path.startsWith('06-figma/received/') && path.endsWith('.json')) {
    redacted = text.replace(/("(?:channel|cursorChannel|sourceChannel)"\s*:\s*")[A-Za-z0-9_-]+"/g,'$1[redacted]"');
  }
  return redacted !== undefined && Buffer.from(redacted).equals(published);
}

export function matchesOriginal(repository, project, {base,pin}) {
  const current = projectPath(repository,project);
  const paths = inventory(base);
  if (!isDeepStrictEqual(paths,inventory(current))) return false;
  const tree = new Map(git(repository,'ls-tree','-rz',pin+':work/'+project).split('\0')
    .filter(Boolean).map(row=>[row.slice(row.indexOf('\t')+1),row.split('\t')[0]]));
  for (const path of paths) {
    const bytes = read(base,path);
    const oid = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if (tree.get(path) !== '100644 blob '+oid || !publishedCopy(path,bytes,read(current,path),current)) return false;
    tree.delete(path);
  }
  return [...tree.keys()].every(path=>['README.md','PUBLICATION.md'].includes(path) || path.startsWith('implementation/'));
}
