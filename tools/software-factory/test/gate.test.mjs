import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fillPipeline } from '../../design-harness/test/fixtures.mjs';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const issue = { number: 13, title: '검색 문구 정렬', scope: 'screen', kind: 'bug' };
function gate(input, code = 2) {
  const r = spawnSync(process.execPath, [cli, 'gate'], { input: JSON.stringify(input), encoding: 'utf8' });
  assert.equal(r.status, code, r.stderr + r.stdout);
  if (code === 1) {
    assert.equal(r.stdout, '');
    assert.ok(r.stderr.trim());
    return;
  }
  return JSON.parse(r.stdout);
}

test('explicit gate stops missing approvals and unrelated routes', () => {
  assert.equal(gate({ issue }).reason, 'approval-required');
  for (const [change, route] of [[{scope:'protected'},'protected'], [{kind:'decision'},'decision'],
    [{kind:'feature'},'spec'], [{scope:'unknown'},'need-info'], [{kind:'unknown'},'need-info']]) {
    assert.equal(gate({issue:{...issue, ...change}}).reason, route);
  }
  gate({issue, approved:true}, 1);
  gate({issue, approval:{approved:true}}, 1);
});
test('standalone gate blocks unapproved presentation modules despite a logic claim', () => {
  const out = gate({issue:{...issue,scope:'logic',steps:'조회',actual:'0',expected:'1',evidence:'계약'},
    target:'src/features/records/mine/myPageTypography.ts'});
  assert.equal(out.reason,'screen-approval-required');
});
test('screen check is bound to the issue and current design project', () => {
  const approval = {project:'missing-project', scope:'문구 정렬', channel:'demo', request:'bad'};
  assert.equal(gate({issue, approval}).reason, 'handoff-required');
  gate({issue, approval:{...approval,project:'../other'}}, 1);
  gate({issue, approval:{...approval,evidence:'../foreign.json'}}, 1);
});

// Only synthetic fixtures in the temporary demo project receive test approvals.
test('real harness rejects missing, stale and mismatched approvals and accepts a fresh matching fixture', async t => {
  const { checkScreen } = await import('../gate.mjs');
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'factory-demo-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const base = join(root, 'work/demo');
  fillPipeline(base);
  const run = (tool, ...args) => {
    const path = fileURLToPath(new URL('../../' + tool, import.meta.url));
    const r = spawnSync(process.execPath, [path,...args,'--root',root,'--project','demo'], {encoding:'utf8'});
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const design = (...args) => run('design-harness/bin/design-harness', ...args);
  for (const stage of ['1','4','5','7']) design('approve',stage,'--by','fixture');
  design('handoff','--force');
  design('approve','8','--by','fixture');
  const evidence = 'control/implementation/observation.json';
  mkdirSync(join(base,'control/implementation'),{recursive:true});
  const observe = (at = Date.now()) => writeFileSync(join(base,evidence),JSON.stringify({
    source:'cursor-talk-to-figma',channel:'demo',observedAt:new Date(at).toISOString(),
    fileKey:'DemoFile',documentName:'Demo',pageId:'0:1',pageName:'Page 1',
    frames:[{nodeId:'1:1',name:'Map',sha256:'a'.repeat(64)}],
  }));
  observe();
  const impl = (...args) => run('implementation-harness/cli.mjs',...args,'--json');
  const {id} = JSON.parse(impl('implementation-request','--channel','demo','--scope','#13 지도 정렬','--evidence',evidence));
  const approval = {request:id,project:'demo',channel:'demo',scope:'지도 정렬'};
  const check = (change = {}, number = 13) => checkScreen(root,number,{...approval,...change});
  assert.equal(check().reason,'implementation-check');
  impl('implementation-approve','--request',id,'--by','fixture');
  assert.equal(check().reason,'implementation-check');
  observe(Date.now()-960000);
  assert.match(check().detail,/fresh/);
  observe();
  assert.equal(check({channel:'other'}).reason,'implementation-check');
  assert.equal(check({scope:'다른 범위'}).reason,'scope-mismatch');
  assert.equal(check({},14).reason,'scope-mismatch');
  assert.equal(check().status,'screen-verified');
  writeFileSync(join(base,'08-handoff/HANDOFF.md'),'changed');
  assert.equal(check().reason,'handoff-required');
});

test('guard blocks missing baseline and protected changes before and after commit', async t => {
  const { checkGuard } = await import('../gate.mjs');
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'factory-guard-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const git = (...args) => {
    const result = spawnSync('git', ['-c','user.name=fixture','-c','user.email=test@example.invalid',
      '-c','commit.gpgsign=false', ...args], {cwd:root, encoding:'utf8'});
    assert.equal(result.status, 0, result.stderr);
  };
  git('init','-q');
  assert.equal(checkGuard(root).reason, 'verification-guard');
  git('commit','--allow-empty','-qm','base');
  git('update-ref','refs/remotes/origin/main','HEAD');
  assert.equal(checkGuard(root).guard, 'passed');
  writeFileSync(join(root,'AGENTS.md'),'fixture');
  git('add','AGENTS.md');
  assert.match(checkGuard(root).detail,/AGENTS.md/);
  git('commit','-qm','fixture');
  assert.match(checkGuard(root).detail,/AGENTS.md/);
});
