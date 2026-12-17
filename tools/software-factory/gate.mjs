import { findOriginal, matchesOriginal } from './design-original.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check, projectPath } from '../design-harness/harness.mjs';
import { checkImplementation } from '../implementation-harness/approval.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const guard = fileURLToPath(new URL('../implementation-harness/guard.mjs', import.meta.url));
const blocked = (reason, detail) => ({ status: 'blocked', reason, detail });

export function checkScreen(repository, number, approval) {
  if (approval === undefined) return blocked('approval-required', '사용자 승인과 승인 후 라이브 조회가 필요합니다.');
  const keys = ['project', 'scope', 'channel', 'request'];
  if (!approval || typeof approval !== 'object' || Array.isArray(approval) ||
      Object.keys(approval).some(k => k !== 'source' && !keys.includes(k)) ||
      ('source' in approval && approval.source !== 'local-original') ||
      keys.some(k => typeof approval[k] !== 'string' || !approval[k].trim())) {
    throw new Error('approval에 project, scope, channel, request 및 선택 항목 source(local-original)만 지정하세요.');
  }
  const { project, scope, channel, request } = approval;
  let base = projectPath(repository, project);
  if (approval.source === 'local-original') {
    let original;
    try {
      original = findOriginal(repository, project);
    } catch {
      return blocked('original-unavailable', '로컬 원본 커밋과 분리된 워크트리를 확인하세요.');
    }
    try {
      if (!matchesOriginal(repository, project, original)) return blocked('original-mismatch', '디자인 원본과 공개본이 일치하지 않습니다.');
    } catch {
      return blocked('original-mismatch', '디자인 파일을 안전하게 대조할 수 없습니다.');
    }
    base = original.base;
  }
  try {
    const design = check(base);
    if (!design.complete) return blocked('handoff-required', design.currentStage ?? 'handoff');
  } catch (error) {
    return blocked('handoff-required', error.message);
  }

  try {
    // Same read-only action as implementation-check. Evidence stays under this project.
    const result = checkImplementation(base, {
      request, channel, evidence: 'control/implementation/observation.json',
    });
    if (result.status !== 'ready' || result.requestId !== request || result.scope !== `#${number} ${scope.trim()}`) {
      return blocked('scope-mismatch', '승인된 이슈 번호와 작업 범위를 확인하세요.');
    }
    return { status: 'screen-verified', project, request, observedAt: result.observedAt };
  } catch (error) {
    return blocked('implementation-check', error.message);
  }
}

export function checkGuard(repository) {
  for (const flags of [['--base', 'origin/main', '--head', 'HEAD'], ['--staged']]) {
    const r = spawnSync(process.execPath, [guard, ...flags], { cwd: repository, encoding: 'utf8' });
    if (r.status !== 0) return blocked('verification-guard', r.stderr?.trim() || '검증 보호 검사 실행 실패');
  }
  return { guard: 'passed' };
}

// Only explicitly reviewed non-rendering modules can skip screen approval.
const logicModules = new Set([
  'src/features/current-location/currentPosition.ts',
  'src/features/records/mine/nicknameEdit.ts',
  'src/features/records/entry/recordDraft.ts',
  'src/features/records/entry/submitRecord.ts',
  'src/features/community/boardApi.ts',
  'src/features/records/recordsApi.ts',
  'src/features/auth/session/authClient.ts',
]);

export function gate({ issue, approval, target }, classification) {
  const { scope, kind, number } = issue;
  if (scope === 'protected') return blocked('protected', classification.next);
  if (kind === 'decision') return blocked('decision', classification.next);
  if (classification.type === 'spec') return blocked('spec', classification.next);
  if (kind !== 'bug' || classification.type === 'need-info') {
    return blocked('need-info', classification.question ?? '기존 오류인지 확인하세요.');
  }
  let result;
  if (scope === 'screen') {
    result = checkScreen(root, number, approval);
    if (result.status === 'blocked') return result;
  } else if (scope === 'logic' && classification.type === 'fix' && approval === undefined) {
    if (typeof target === 'string' && target.startsWith('src/features/') && !logicModules.has(target)) {
      return blocked('screen-approval-required', '화면 영향이 불명확합니다. screen으로 다시 분류하고 승인 범위를 확인하세요.');
    }
    result = { status: 'repro-only' };
  } else {
    return blocked('need-info', '화면 영향과 작업 범위를 확인하세요.');
  }
  const protection = checkGuard(root);
  return protection.guard === 'passed' ? { ...result, ...protection } : protection;
}
