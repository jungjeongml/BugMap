import {spawnSync} from 'node:child_process';

// Call only for a deliberate access check or a reviewed publish --apply.
export function publisherToken(value=process.env.BUGMAP_GITHUB_TOKEN,platform=process.platform,run=spawnSync) {
  if (value?.trim()) return value.trim();
  if (platform!=='darwin') throw Error('GitHub 게시 토큰이 없습니다.');
  const result=run('/usr/bin/security',[
    'find-generic-password','-a','jungjeongml','-s','BugMap Factory GitHub','-w'
  ],{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:60000});
  if (result.status!==0 || !result.stdout?.trim()) throw Error('Mac 키체인에서 BugMap 게시 토큰을 읽지 못했습니다.');
  return result.stdout.trim();
}
