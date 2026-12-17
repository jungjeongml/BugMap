#!/usr/bin/env node
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';

const [sha,id,name]=process.argv.slice(2);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
delete process.env.BUGMAP_GITHUB_TOKEN;
delete process.env.BUGMAP_ATTEST_KEY;
const run=(cmd,args,env=process.env)=>spawnSync(cmd,args,{env,encoding:'utf8',timeout:300000,maxBuffer:24*1024*1024});

function acceptance(){
  const env={...process.env,CI:'1',EXPO_NO_DOTENV:'1',
    AUTH_TEST_DATABASE_URL:'postgresql://bugmap:bugmap_local@127.0.0.1:55432/bugmap',
    MEDIA_TEST_S3_URL:'http://127.0.0.1:8333'};
  if(run('npm',['--prefix','server','run','build'],env).status!==0) throw Error('server build failed');
  const result=run(process.execPath,['--test','--test-reporter=tap','--test-concurrency=1',
    'server/test/my-page.acceptance.test.mjs','server/test/my-page.browser.mjs',
    'server/test/community-read.browser.mjs'],env);
  const count=Number(result.stdout?.match(/^# pass (\d+)$/m)?.[1]);
  if(result.status!==0 || !(count>=3) || /^# (skipped|todo|fail|cancelled) [1-9]/m.test(result.stdout)){
    console.error(result.stdout?.split('\n').filter(s=>s.startsWith('not ok ')).join('\n'));
    throw Error('local acceptance failed or skipped');
  }
  return count;
}

function security(){
  const failures=[];
  for(const dir of ['.','server']){
    const r=run('npm',['--prefix',dir,'audit','--include=dev','--json','--audit-level=high']);
    const report=JSON.parse(r.stdout);
    const counts=report.metadata?.vulnerabilities;
    if(!counts || !Number.isInteger(counts.high) || !Number.isInteger(counts.critical)) throw Error('audit unavailable');
    if(r.status!==0 || counts.high || counts.critical) failures.push(dir+' high='+counts.high+' critical='+counts.critical);
  }
  const base=git('merge-base','origin/main',sha);
  const patch=git('diff','--no-ext-diff','--no-textconv','--no-renames',base,sha,'--');
  const secret=/-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{30,}|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16}|(?:token|password|secret|api[_-]?key)\s*[:=]\s*["'][^"']{16,}["']/i;
  if(patch.split('\n').some(line=>line.startsWith('+') && !line.startsWith('+++ ') && secret.test(line))) {
    failures.push('potential secret in candidate');
  }
  if(failures.length) throw Error(failures.join(', '));
  return 3;
}

function device(){
  const path=join(homedir(),'.config','bugmap-factory','devices',sha+'-'+id+'.json');
  const data=JSON.parse(readFileSync(path,'utf8'));
  if(data.sha!==sha || data.issue!==Number(id) || data.physical!==true ||
     !['ios','android'].includes(data.platform) || !data.model?.trim() || !data.tester?.trim() ||
     !Array.isArray(data.checks) || !data.checks.length ||
     !data.checks.every(c=>c.status==='passed' && c.scenario?.trim() && c.observed?.trim())) {
    throw Error('missing or incomplete physical device report');
  }
  return data.checks.length;
}

try {
  if(!/^[a-f0-9]{40}$/.test(sha) || sha!==git('rev-parse','HEAD') || !/^[1-9]\d*$/.test(id) ||
     !Number.isSafeInteger(Number(id)) || !['acceptance','security','device'].includes(name)) throw Error('invalid candidate');
  const passed={acceptance,security,device}[name]();
  if(sha!==git('rev-parse','HEAD')) throw Error('candidate changed');
  console.log(JSON.stringify({sha,issue:Number(id),name,status:'passed',passed,failed:0,skipped:0}));
} catch(error) {
  console.error(name+': '+(error.code || (error instanceof SyntaxError ? 'invalid report' : error.message.split('\n')[0])));
  process.exitCode=1;
}
