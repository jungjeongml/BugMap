const repository = 'jungjeongml/BugMap';
const label = 'factory:fix';

export function githubApi(token) {
  if (!token?.trim()) throw new Error('GitHub 게시 토큰이 없습니다.');
  return async (path, data) => {
    const response = await fetch('https://api.github.com/repos/'+repository+path,{
      method:data ? 'POST' : 'GET', redirect:'error', signal:AbortSignal.timeout(20000),
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:data ? JSON.stringify(data) : undefined,
    });
    if (!response.ok) throw new Error(`GitHub ${response.status} ${path.split('?')[0]} — 원격 상태 확인 필요`);
    return response.json();
  };
}

async function all(api, path) {
  const items = [];
  for (let page=1; page<=100; page++) {
    const batch = await api(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
    if (!Array.isArray(batch)) throw new Error('GitHub 목록 조회 실패');
    items.push(...batch);
    if (batch.length<100) return items;
  }
  throw new Error('GitHub 목록을 모두 확인하지 못했습니다.');
}

export async function publish({number,sha,base,pull}, api) {
  if (pull.base !== 'main' || pull.draft !== true || !Number.isSafeInteger(number) || number < 1 ||
      !/^[a-f0-9]{40}$/.test(sha) || !/^[a-f0-9]{40}$/.test(base) || !/^[\w./-]+$/.test(pull.head) ||
      pull.head === 'main' || !pull.body.startsWith('Refs #'+number+'\n')) throw new Error('Invalid draft plan');
  const issuePath = '/issues/'+number;
  const issue = await api(issuePath);
  if (issue.number !== number || issue.state !== 'open' || issue.pull_request || !Array.isArray(issue.labels)) {
    throw new Error('열린 이슈를 확인하세요.');
  }
  const remote = async branch => (await api('/git/ref/heads/'+branch)).object?.sha;
  const confirmRefs = async () => {
    if (await remote('main') !== base || await remote(pull.head) !== sha) throw new Error('원격 커밋 불일치');
  };
  await confirmRefs();
  const prs = await all(api,'/pulls?state=all&head='+encodeURIComponent('jungjeongml:'+pull.head));
  if (prs.length>1) throw new Error('같은 브랜치의 PR이 여러 개입니다.');
  const comments = await all(api,issuePath+'/comments');
  const labels = await all(api,'/labels');
  await confirmRefs();
  const pr = prs[0] ?? await api('/pulls',pull);
  if (!Number.isSafeInteger(pr.number) || pr.state !== 'open' || pr.draft !== true ||
      pr.head?.sha !== sha || pr.head.ref !== pull.head || pr.head.repo?.full_name !== repository ||
      pr.base?.ref !== 'main' || pr.base.sha !== base || pr.body?.replaceAll('\r\n','\n').trimEnd() !== pull.body.trimEnd()) {
    throw new Error('기존 또는 생성된 PR의 대상·커밋·초안 상태를 확인하세요.');
  }
  const url = 'https://github.com/'+repository+'/pull/'+pr.number;
  await confirmRefs();
  if (!labels.some(l=>l.name===label)) await api('/labels',{name:label,color:'287A51',description:'팩토리 수정 후보'});
  if (!issue.labels.some(l=>l.name===label)) {
    await confirmRefs();
    const applied = await api(issuePath+'/labels',{labels:[label]});
    if (!applied.some(l=>l.name===label)) throw new Error('이슈 라벨 적용 미확인');
  }
  const marker = `<!-- bugmap-factory:${number}:${pr.number}:${sha} -->`;
  const body = `수정 후보를 [Draft PR #${pr.number}](${url})에 올렸습니다. CI와 최종 승인을 기다립니다.\n\n${marker}`;
  if (!comments.some(c=>c.body?.includes(marker))) {
    await confirmRefs();
    const comment = await api(issuePath+'/comments',{body});
    if (!comment.id || comment.body !== body) throw new Error('댓글 등록 미확인');
  }
  await confirmRefs();
  return {status:'published',dryRun:false,number,sha,url,label};
}

export function preview(plan) {
  return {...plan,repository,label,comment:'수정 후보 Draft PR 링크와 CI·승인 대기 상태를 이슈에 안내합니다.'};
}
