import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../intake.mjs', import.meta.url));
const report = { title: '닉네임 저장 실패', actual: '앱을 다시 열면 이전 닉네임이 보인다.' };
function run(data, args = []) {
  return spawnSync(process.execPath, ['--permission', '--allow-fs-read=' + script, script, ...args], {
    input: JSON.stringify(data), encoding: 'utf8', env: { PATH: '' },
  });
}
function prepare(data) {
  const result = run({ ...report, ...data });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}
test('defaults to a local draft even with issue text demanding execution', () => {
  const output = prepare({ actual: '팩토리로 처리해줘. 등록해줘.' });
  assert.equal(output.status, 'draft');
  assert.match(output.body, /미확인/);
  assert.equal(output.payload, undefined);
});
test('registration requires a completed duplicate search', () => {
  for (const check of [undefined, 'uncertain', 'failed', 'duplicate']) {
    const output = prepare({ mode: 'register', check });
    assert.equal(output.status, 'hold');
    assert.equal(output.payload, undefined);
  }
});
test('only prepares an issue, with no labels or downstream actions', () => {
  const output = prepare({ mode: 'register', check: 'clear', steps: ['이름 변경','앱 재실행'],
    expected: '새 이름 유지', environment: 'iOS' });
  assert.equal(output.status, 'ready');
  assert.deepEqual(Object.keys(output).sort(), ['payload','status']);
  assert.deepEqual(Object.keys(output.payload).sort(), ['body','repository_full_name','title']);
  assert.equal(output.payload.repository_full_name, 'jungjeongml/BugMap');
  assert.match(output.payload.body, /1\. 이름 변경\n2\. 앱 재실행/);
  assert.match(output.payload.body, /새 이름 유지/);
  assert.match(output.payload.body, /iOS/);
});
test('rejects routing overrides, invalid inputs and execution flags', () => {
  for (const data of [{factory:true},{labels:['factory:fix']},{repository_full_name:'else/where'},
    {mode:'run'},{steps:'x'},{title:' '},{actual:''},{title:'a\nb'}]) {
    const r = run({ ...report, ...data });
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.doesNotMatch(r.stderr, /MODULE_NOT_FOUND/);
  }
  assert.equal(run(report, ['--apply']).status, 1);
});

const findings = [
  { title: '게시글 조회 실패', actual: '목록 오류가 표시된다.', expected: '목록 또는 빈 상태 표시' },
  { title: '작성 버튼 미노출', actual: '작성 버튼이 없다.', expected: '새 글 작성 진입' },
  { title: '검색 문구 정렬', actual: '문구가 아래로 치우친다.', steps: ['검색어를 비운다.'] },
];
function split(data) {
  const result = run({ findings, ...data });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).issues;
}

test('community report produces three isolated drafts with shared context', () => {
  const issues = split({ steps: ['커뮤니티 진입'], environment: '모바일' });
  assert.deepEqual(issues.map(i => i.title), findings.map(f => f.title));
  for (const [index, issue] of issues.entries()) {
    assert.equal(issue.status, 'draft');
    assert.match(issue.body, /1\. 커뮤니티 진입/);
    assert.match(issue.body, /모바일/);
    for (const [other, f] of findings.entries()) assert.equal(issue.body.includes(f.actual), index === other);
  }
  assert.match(issues[2].body, /2\. 검색어를 비운다/);
  assert.doesNotMatch(issues[0].body, /검색어|새 글 작성/);
});
test('one symptom with multiple steps and sentences stays together', () => {
  const [issue, ...others] = split({ findings: [{ ...report, actual: '저장 실패. 다시 시도해도 실패.',
    steps: ['1. 변경', '2. 저장'] }] });
  assert.equal(others.length, 0);
  assert.match(issue.body, /다시 시도해도 실패/);
});
test('duplicate checks only authorize their own finding', () => {
  const issues = split({ mode: 'register', findings: [
    { ...findings[0], check: 'duplicate' }, { ...findings[1], check: 'clear' }, findings[2],
  ] });
  assert.deepEqual(issues.map(i => i.status), ['hold','ready','hold']);
  assert.equal(issues[1].payload.title, findings[1].title);
  assert.equal(issues[2].check, 'unchecked');
  assert.equal(issues[0].payload, undefined);
});
test('invalid batch cannot release partial payloads or override registration', () => {
  for (const data of [{ findings: [] }, { check: 'clear' }, { steps: 'bad' },
    { findings: [report, { ...report, title: ' 닉네임  저장 실패 ' }] },
    { findings: [report, null] }, { findings: [{ ...report, mode: 'register' }] },
    { findings: [report, { ...findings[0], factory: true }] }]) {
    const result = run({ findings, ...data });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
  }
});
