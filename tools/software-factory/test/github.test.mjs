import test from 'node:test';
import assert from 'node:assert/strict';
import { publish } from '../github.mjs';

const sha = 'a'.repeat(40), base = 'b'.repeat(40);
const plan = {number:42,sha,base,pull:{title:'수정',head:'factory/issue-42',base:'main',draft:true,body:'Refs #42\n'}};
function fake() {
  const state = {head:sha, main:base, labels:['bug'], comments:[], pulls:[], writes:[], issue:'open', labelExists:false};
  const api = async (path, data) => {
    if (data) state.writes.push(path);
    if (path === '/issues/42') return {number:42,state:state.issue,labels:state.labels.map(name=>({name}))};
    if (path === '/git/ref/heads/main') return {object:{sha:state.main}};
    if (path.startsWith('/git/ref/heads/')) return {object:{sha:state.head}};
    if (path.startsWith('/pulls?')) return state.pulls;
    if (path === '/pulls') {
      assert.equal(data.draft,true);
      const pr = {body:data.body,number:61,state:'open',draft:true,head:{sha:state.head,ref:data.head,repo:{full_name:'jungjeongml/BugMap'}},base:{ref:data.base,sha:state.main}};
      state.pulls.push(pr);
      return pr;
    }
    if (path.startsWith('/labels?')) return state.labelExists ? [{name:'factory:fix'}] : [];
    if (path === '/labels') {state.labelExists=true; return data;}
    if (path === '/issues/42/labels') {
      state.labels.push(...data.labels);
      return state.labels.map(name=>({name}));
    }
    if (path.startsWith('/issues/42/comments?')) return state.comments;
    if (path === '/issues/42/comments') {
      state.comments.push(data);
      if (state.timeout) throw new Error('timeout');
      return {id:88,...data};
    }
    throw new Error('unexpected '+path);
  };
  return {state,api};
}
test('draft, additive label and linked comment can be resumed without duplicate writes', async () => {
  const {state,api} = fake();
  state.timeout=true;
  await assert.rejects(publish(plan,api),/timeout/);
  assert.deepEqual(state.writes,['/pulls','/labels','/issues/42/labels','/issues/42/comments']);
  assert.deepEqual(state.labels,['bug','factory:fix']);
  assert.match(state.comments[0].body,/pull\/61/);
  state.writes=[];
  assert.equal((await publish(plan,api)).status,'published');
  assert.deepEqual(state.writes,[]);
});
test('remote drift, closed issues and incompatible PRs stop all writes', async () => {
  for (const change of [{head:base},{main:sha},{issue:'closed'},{pulls:[{state:'closed'}]},
    {pulls:[{draft:false,state:'open'}]}]) {
    const {state,api} = fake();
    Object.assign(state,change);
    await assert.rejects(publish(plan,api));
    assert.deepEqual(state.writes,[]);
  }
});

test('reuses a matching draft and label after a partial failure, checks every comments page',async () => {
  const {state,api} = fake();
  await publish(plan,api);
  state.writes=[];
  const pages = [];
  const paginate = (path,data) => {
    if (path.startsWith('/issues/42/comments?')) {
      pages.push(path);
      if (path.endsWith('page=1')) return Array(100).fill({body:'other'});
    }
    return api(path,data);
  };
  await publish(plan,paginate);
  assert.equal(pages.length,2);
  assert.deepEqual(state.writes,[]);
  state.pulls[0].body='Another issue';
  await assert.rejects(publish(plan,api));
  assert.deepEqual(state.writes,[]);
});

test('transport sends only GET or POST to the fixed repository and does not expose tokens',async t => {
  const { githubApi } = await import('../github.mjs');
  assert.throws(()=>githubApi(''));
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url,options) => {
    calls.push([url,options.method,options.redirect]);
    assert.equal(options.headers.Authorization,'Bearer fixture-secret');
    return {ok:false,status:403};
  });
  await assert.rejects(githubApi('fixture-secret')('/issues/42'),error =>
    error.message.includes('403') && !error.message.includes('fixture-secret'));
  assert.deepEqual(calls,[['https://api.github.com/repos/jungjeongml/BugMap/issues/42','GET','error']]);
});

test('rejects PR base changes before any label, comment or success', async () => {
  const {state,api} = fake();
  const changed = async (path,data) => {
    const value = await api(path,data);
    if (path === '/pulls') value.base.sha = sha;
    return value;
  };
  await assert.rejects(publish(plan,changed));
  assert.deepEqual(state.writes,['/pulls']);
  state.writes=[];
  await assert.rejects(publish(plan,api));
  assert.deepEqual(state.writes,[]);
});
test('ref drift while posting a label stops the next write', async () => {
  const {state,api} = fake();
  await assert.rejects(publish(plan,async (path,data)=>{
    const result = await api(path,data);
    if (path === '/labels') state.main=sha;
    return result;
  }));
  assert.deepEqual(state.writes,['/pulls','/labels']);
});
