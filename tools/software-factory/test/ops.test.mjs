import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {mkdtempSync,rmSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('installation in a disposable repo and public key validation',t=>{
  const cwd=mkdtempSync(join(realpathSync(tmpdir()),'ops-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const run=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../ops/setup.mjs',import.meta.url)),...args],{cwd,encoding:'utf8'});
  spawnSync('git',['init','-q'],{cwd});
  const key=()=>generateKeyPairSync('ed25519').publicKey.export({format:'der',type:'spki'}).toString('base64');
  const first=key(),second=key();
  const setup=run('install');
  assert.equal(setup.status,0,setup.stderr);
  assert.equal(run('trust',first,first).status,1);
  assert.equal(run('trust','bad',second).status,1);
  assert.equal(run('trust',first,second).status,0);
  assert.equal(run('trust',second,first).status,1);
  const state=JSON.parse(run('status').stdout);
  assert.equal(state.publicKeys,true);
  assert.deepEqual(state.runners,{acceptance:true,security:true,device:true});
  assert.equal(run('status').stdout.includes(first),false);
});

test('a device runner refuses missing reports, wrong candidates and incomplete checks',async t=>{
  const {mkdirSync,writeFileSync}=await import('node:fs');
  const cwd=mkdtempSync(join(realpathSync(tmpdir()),'device-check-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const git=(...args)=>spawnSync('git',['-c','user.name=fixture','-c','user.email=test@example.invalid',
    '-c','commit.gpgsign=false',...args],{cwd,encoding:'utf8'}).stdout.trim();
  git('init','-q');
  git('commit','--allow-empty','-qm','test');
  const sha=git('rev-parse','HEAD');
  const run=()=>spawnSync(process.execPath,[fileURLToPath(new URL('../ops/runner.mjs',import.meta.url)),sha,'42','device'],
    {cwd,env:{HOME:cwd,PATH:process.env.PATH},encoding:'utf8'});
  const dir=join(cwd,'.config/bugmap-factory/devices');
  mkdirSync(dir,{recursive:true});
  const report={sha,issue:42,physical:true,platform:'ios',model:'fixture',tester:'test',
    checks:[{scenario:'test',observed:'test',status:'passed'}]};
  const write=patch=>writeFileSync(join(dir,sha+'-42.json'),JSON.stringify({...report,...patch}));
  assert.equal(run().status,1);
  for(const invalid of [{physical:false},{checks:[]},{issue:13},{sha:'0'.repeat(40)}]){
    write(invalid);
    assert.equal(run().status,1);
  }
  write({});
  assert.equal(JSON.parse(run().stdout).passed,1);
});

test('one account keeps two independent encrypted keys across repeated init',async t=>{
  const {readFileSync,writeFileSync,statSync}=await import('node:fs');
  const home=mkdtempSync(join(realpathSync(tmpdir()),'two-keys-'));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  const openssl=spawnSync('sh',['-c','command -v openssl'],{encoding:'utf8'}).stdout.trim();
  // Supply disposable passphrases to OpenSSL without changing the production CLI.
  writeFileSync(join(home,'openssl'),`#!/bin/sh
case "$1" in
  genpkey) exec "$REAL_SSL" "$@" -pass env:TEST_PASSWORD ;;
  pkey) exec node -e 'const c=require("node:crypto");const k=c.createPrivateKey({key:require("node:fs").readFileSync(process.argv[1]),passphrase:process.env.TEST_PASSWORD});process.stdout.write(c.createPublicKey(k).export({format:"der",type:"spki"}))' "$3"  ;;
  base64) exec "$REAL_SSL" "$@" ;;
esac
`,{mode:0o700});
  function init(role) {
    const r=spawnSync('sh',[fileURLToPath(new URL('../ops/key.sh',import.meta.url)),'init',role],
      {encoding:'utf8',env:{HOME:home,PATH:home+':'+process.env.PATH,REAL_SSL:openssl,TEST_PASSWORD:'fixture-'+role}});
    assert.equal(r.status,0,r.stderr);
    const file=join(home,'.config/bugmap-factory',role+'.pem');
    assert.match(readFileSync(file,'utf8'),/^-----BEGIN ENCRYPTED PRIVATE KEY-----/);
    assert.equal(statSync(file).mode & 0o077,0);
    assert.match(r.stdout,new RegExp('^'+role+' MCow[A-Za-z0-9+/=]+\\n$'));
    return r.stdout.split(' ')[1];
  }
  const verification=init('verification'),review=init('review');
  assert.notEqual(verification,review);
  assert.equal(init('verification'),verification);
  assert.equal(init('review'),review);
});

test('publisher uses only the designated Keychain item and hides failures',async()=>{
  const {publisherToken}=await import('../ops/publisher-token.mjs');
  const never=()=>assert.fail('unexpected Keychain access');
  assert.equal(publisherToken('explicit','darwin',never),'explicit');
  assert.throws(()=>publisherToken('','linux',never),/토큰/);
  assert.equal(publisherToken('','darwin',(file,args)=>{
    assert.equal(file,'/usr/bin/security');
    assert.deepEqual(args,['find-generic-password','-a','jungjeongml','-s','BugMap Factory GitHub','-w']);
    return {status:0,stdout:'fixture\n'};
  }),'fixture');
  for(const result of [{status:1,stdout:'secret',stderr:'secret'},{status:0,stdout:' '}])
    assert.throws(()=>publisherToken('','darwin',()=>result),e=>e.message.includes('키체인')&&!e.message.includes('secret'));
});
