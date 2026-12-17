import {execFileSync,spawnSync} from 'node:child_process';
import {createPublicKey} from 'node:crypto';
import {chmodSync, mkdirSync, readFileSync, writeFileSync, renameSync, statSync} from 'node:fs';
import {join} from 'node:path';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const get=name=>spawnSync('git',['config','--local','--get','factory.'+name],{encoding:'utf8'}).stdout.trim();
const set=(name,value)=>git('config','--local','factory.'+name,value);
const names=['acceptance','security','device'];
const runner=join(git('rev-parse','--path-format=absolute','--git-common-dir'),'bugmap-factory','runner.mjs');
const source=readFileSync(new URL('./runner.mjs',import.meta.url));
function valid(value){
  try{
    const key=createPublicKey({key:Buffer.from(value,'base64'),type:'spki',format:'der'});
    return key.asymmetricKeyType==='ed25519' && key.export({type:'spki',format:'der'}).toString('base64')===value;
  }catch{return false;}
}
try {
  const [command,a,b]=process.argv.slice(2);
  if(command==='install'){
    if(names.some(name=>get(name+'Runner') && get(name+'Runner')!==runner)) throw Error('existing custom runner');
    mkdirSync(join(runner,'..'),{recursive:true,mode:0o700});
    const tmp=runner+'.'+process.pid;
    writeFileSync(tmp,source,{flag:'wx',mode:0o700});
    chmodSync(tmp,0o700);
    renameSync(tmp,runner);
    for(const name of names) set(name+'Runner',runner);
  } else if(command==='trust'){
    if(!valid(a)||!valid(b)||a===b) throw Error('two distinct Ed25519 SPKI public keys required');
    for(const [name,key] of [['verificationKey',a],['reviewKey',b]]) {
      if(get(name) && get(name)!==key) throw Error('existing public key differs');
    }
    set('verificationKey',a);
    set('reviewKey',b);
  } else if(command!=='status') throw Error('install | status | trust <verification-public> <review-public>');
  const v=get('verificationKey'), r=get('reviewKey');
  const runners=Object.fromEntries(names.map(name=>{
    const path=get(name+'Runner');
    try{return [name,path===runner && !!(statSync(path).mode & 0o100) && readFileSync(path).equals(source)];}
    catch{return [name,false];}
  }));
  console.log(JSON.stringify({runners,publicKeys:valid(v)&&valid(r)&&v!==r,githubTokenPresent:!!process.env.BUGMAP_GITHUB_TOKEN}));
} catch(error){console.error(error.message);process.exitCode=1;}
