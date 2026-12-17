import {publisherToken} from './ops/publisher-token.mjs';
import { readFileSync } from 'node:fs';

const fields = new Set(['number', 'title', 'kind', 'scope', 'steps', 'actual', 'expected', 'evidence']);
const kinds = ['bug', 'feature', 'decision', 'unknown'];
const scopes = ['logic', 'screen', 'protected', 'unknown'];

function validate(issues) {
  if (!Array.isArray(issues)) throw new Error('이슈 배열이 필요합니다.');
  const seen = new Set();
  for (const [index, issue] of issues.entries()) {
    const fail = message => { throw new Error(`${index + 1}번째 항목 오류 — ${message}`); };
    if (!issue || typeof issue !== 'object' || Array.isArray(issue)) fail('객체가 필요합니다.');
    if (!Number.isSafeInteger(issue.number) || issue.number < 1 || seen.has(issue.number)) {
      fail('number는 중복 없는 양의 정수여야 합니다.');
    }
    seen.add(issue.number);
    for (const [key, value] of Object.entries(issue)) {
      if (!fields.has(key)) fail('허용하지 않는 필드입니다.');
      if (key !== 'number' && typeof value !== 'string') fail(`${key}는 문자열이어야 합니다.`);
    }
    if (!issue.title?.trim()) fail('title이 필요합니다.');
    if (!kinds.includes(issue.kind ?? 'unknown')) fail('kind를 확인하세요.');
    if (!scopes.includes(issue.scope ?? 'unknown')) fail('scope를 확인하세요.');
  }
}

function classify({ number, title, kind, scope, steps, actual, expected, evidence }) {
  const result = (type, reason, next, question = null) =>
    ({ number, title, type, reason, next, question, evidence: evidence?.trim() || null });
  const ask = question => result('need-info', '판정에 필요한 정보가 부족합니다.', '답변 후 다시 분류', question);

  if (scope === 'protected') {
    return result('human', '보호된 검증 기준에 영향을 줍니다.', '관리자의 별도 기준 검토',
      '기준을 변경해야 하는 이유와 전후 검증 결과가 있나요?');
  }
  if (kind === 'decision') {
    return result('human', '확정되지 않은 정책이 있습니다.', '사람의 정책 결정 후 다시 분류',
      '어떤 정책을 적용할지 결정해 주세요.');
  }
  if (kind === 'feature') {
    return result('spec', '새 기능 또는 동작 변경 요청입니다.', '명세 초안과 사람 승인 후 화면 영향 검토');
  }
  if (scope === 'screen') {
    return result('human', '화면 구현 승인이 필요합니다.',
      'Figma 조회 → 사용자 직접 승인 → 재조회 → implementation-check',
      '대상 화면과 상태, Figma 채널을 확인해 주세요.');
  }
  if (kind !== 'bug') return ask('기존 동작의 오류인가요, 새 기능 요청인가요?');
  if (scope !== 'logic') return ask('화면이나 보호 경로에 영향이 있는지 확인할 수 있나요?');
  const missing = [['재현 절차', steps], ['실제 결과', actual], ['기대 결과', expected],
    ['확정된 기준의 출처', evidence]].filter(([, value]) => !value?.trim()).map(([label]) => label);
  if (missing.length) return ask(`${missing.join(', ')}을(를) 알려 주세요.`);
  if (actual.trim() === expected.trim()) return ask('실제 결과와 기대 결과가 어떻게 다른가요?');
  return result('fix', '기준과 재현 정보가 있는 로직 오류 후보입니다.', '계획 수립 및 독립적인 재현 확인');
}

try {
  const command = process.argv[2];
  const apply = command === 'publish' && process.argv.length === 4 && process.argv[3] === '--apply';
  if ((!apply && process.argv.length !== 3) ||
      !['triage', 'gate', 'start', 'repro', 'fix', 'review', 'publish'].includes(command) || process.stdin.isTTY) {
    throw new Error('사용법: node tools/software-factory/cli.mjs triage|gate|start|repro|fix|review|publish < input.json');
  }
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (process.argv[2] === 'triage') {
    validate(input);
    console.log(JSON.stringify({ dryRun: true, issues: input.map(classify) }, null, 2));
  } else {
    const reviewing = command === 'review' || command === 'publish';
    const allowed = ['issue','approval','target'];
    if (command !== 'gate' && command !== 'start') allowed.push('test');
    if (reviewing) allowed.push('candidate','verification','review');
    if (command === 'fix') allowed.push('proof','edit');
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(key => !allowed.includes(key))) {
      throw new Error('입력 객체의 허용 필드를 확인하세요.');
    }
    validate([input.issue]);
    const classification = classify(input.issue);
    let result;
    if (reviewing) {
      result = (await import('./review.mjs')).reviewCandidate(input, classification);
      if (result.status === 'reviewed') {
        const { publish, githubApi, preview } = await import('./github.mjs');
        result = apply ? await publish(result,githubApi(publisherToken())) : preview(result);
      }
    } else if (command === 'start') {
      result = (await import('./workspace.mjs')).start(input,classification);
    } else if (command === 'gate') {
      result = (await import('./gate.mjs')).gate(input,classification);
    } else {
      result = (await import('./repair.mjs')).repair(command,input,classification);
    }
    console.log(JSON.stringify({ number: input.issue.number, ...result }, null, 2));
    if (result.status === 'blocked') process.exitCode = 2;
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? '입력 JSON을 확인하세요.' : error.message);
  process.exitCode = 1;
}
