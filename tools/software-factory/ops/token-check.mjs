// Read-only. Supply a token via the local terminal or a secret manager.
import {publisherToken} from './publisher-token.mjs';
import {githubApi} from '../github.mjs';
try {
  const api=githubApi(publisherToken());
  const [repo,issues,pulls,main] = await Promise.all([
    api(''),api('/issues?per_page=1'),api('/pulls?per_page=1'),api('/git/ref/heads/main'),
  ]);
  if(repo.full_name!=='jungjeongml/BugMap'||!Array.isArray(issues)||!Array.isArray(pulls)||!main.object?.sha)
    throw Error('저장소 또는 응답 불일치');
  console.log('BugMap 저장소·이슈·PR·main 조회 성공. 쓰기 권한은 별도 확인이 필요합니다.');
} catch(error) {console.error(error.message);process.exitCode=1;}
