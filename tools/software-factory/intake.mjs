// Only the intake skill can submit a prepared payload through the GitHub connector.
import { readFileSync } from 'node:fs';

const fields = new Set(['title', 'actual', 'steps', 'expected', 'environment', 'mode', 'check']);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

function prepare(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !fields.has(key))) throw new Error('입력 필드를 확인하세요.');
  const { mode = 'draft', check = 'unchecked', title, actual, steps = [], expected, environment } = input;
  if (!['draft', 'register'].includes(mode) ||
      !['unchecked', 'clear', 'duplicate', 'uncertain', 'failed'].includes(check)) {
    throw new Error('요청 방식과 중복 확인 상태를 확인하세요.');
  }
  if (!nonempty(title) || /[\r\n]/.test(title) || !nonempty(actual) ||
      !Array.isArray(steps) || !steps.every(nonempty) ||
      [expected, environment].some(value => value !== undefined && !nonempty(value))) {
    throw new Error('한 줄 제목과 현상이 필요합니다. 재현 순서는 문자열 배열로 작성하세요.');
  }
  const body = [
    ['관찰한 현상 또는 요청', actual.trim()],
    ['재현 순서', steps.map((step, i) => `${i + 1}. ${step.trim()}`).join('\n')],
    ['기대 결과', expected?.trim()],
    ['실행 환경', environment?.trim()],
  ].map(([name, value]) => `## ${name}\n${value || '미확인'}`).join('\n\n');
  const draft = { title: title.trim(), body };
  if (mode === 'draft') return { status: 'draft', ...draft };
  if (check !== 'clear') return { status: 'hold', check, ...draft };
  return { status: 'ready', payload: { repository_full_name: 'jungjeongml/BugMap', ...draft } };
}

const shared = new Set(['findings', 'mode', 'steps', 'environment']);

function splitIntake(input) {
  const { findings, mode = 'draft', steps = [], environment } = input;
  if (Object.keys(input).some(key => !shared.has(key)) ||
      !Array.isArray(findings) || !findings.length ||
      !Array.isArray(steps) || !steps.every(nonempty) ||
      (environment !== undefined && !nonempty(environment))) {
    throw new Error('공통 정보와 개별 문제 목록을 확인하세요. 중복 확인은 문제별로 필요합니다.');
  }
  const titles = new Set();
  const issues = findings.map((finding, index) => {
    if (!finding || typeof finding !== 'object' || Array.isArray(finding) ||
        Object.hasOwn(finding, 'mode') || !nonempty(finding.title) ||
        (finding.steps !== undefined && !Array.isArray(finding.steps))) {
      throw new Error(`${index + 1}번째 문제의 입력을 확인하세요.`);
    }
    const key = finding.title.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
    if (titles.has(key)) throw new Error('같은 제목의 문제가 있습니다. 중복 여부를 확인하세요.');
    titles.add(key);
    return prepare({ environment, ...finding, mode, steps: [...steps, ...(finding.steps ?? [])] });
  });
  return { issues };
}

try {
  if (process.argv.length !== 2 || process.stdin.isTTY) throw new Error('표준 입력으로 JSON 객체 하나를 전달하세요.');
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const result = Object.hasOwn(input ?? {}, 'findings') ? splitIntake(input) : prepare(input);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof SyntaxError ? '입력 JSON을 확인하세요.' : error.message);
  process.exitCode = 1;
}
