---
name: design-flow
description: Use when coordinating or resuming this repository's design harness across research, structure, wireframes, design system, Figma, critique and handoff stages.
---

# Design flow

[공통 계약](references/protocol.md)을 읽고 전체 흐름을 조정한다. 스킬 호출 자체는 실제 디자인 단계 승인이 아니다.

1. 저장소/project를 확정하고 기준 문서·공통 입력을 읽는다. check --json으로 첫 미통과 단계·issues·승인 해시를 확인한다. 이전 결과로 건너뛰지 않는다.
2. 아래 소유자에게 현재 단계만 위임한다. [위임 패킷](references/dispatch.md)에 목적·원본/캡처·해시·허용 경로·사람 전용 기록 금지·반환 형식을 담는다. 순차 단계는 병렬로 시작하지 않는다.
3. 반환 파일과 캡처를 직접 확인하고 CLI 검사를 실행한다. 미해결 필수 조건은 소유자에게 돌리고 도구 실패는 blocked로 남긴다.
4. 준비된 결과를 design_critic의 **새 인스턴스·새 맥락**에 비평받는다. 예: fork_turns: none. 작성 대화·설득·이전 총평을 전달하지 않는다. 재검토도 새 비평가다. 원문과 검토 버전을 단계 critique.md에 보존한다.
5. 중요한 지적을 수정한 뒤 check를 재실행한다. 의미 검수와 기계 검사를 모두 마친 자동 단계만 다음 단계로 진행한다.

| 단계 | 담당 | 스킬 |
|---|---|---|
| 1 PRD | 조정자 | 요구사항·수용 조건 준비 |
| 2 리서치 | design_researcher | design-research |
| 3 구조·4 와이어프레임 | design_architect | design-structure |
| 5 디자인 시스템 | design_system_designer | design-system |
| 6 Figma·검증용 HTML | design_figma_builder | design-figma |
| 7 검증 | 조정자 + 새 design_critic | lint:web·요구사항 대조·비평 |
| 8 핸드오프 | 조정자 | 선행 승인 확인 후 handoff |

## 승인 사이에는 계속 진행

새 프로젝트의 첫 PRD 승인 전에 control/project.json에 `"designFlowVersion": 2`를 넣는다. 첫 구현과 후속 상태를 구분하고 사진 원본·비율·공통 컴포넌트·화면 폭·렌더링 환경을 먼저 정한다. 기존 승인 프로젝트에는 설정을 소급해 넣지 않는다. 기본 검증은 정적이다. 사용자가 프로토타입 재생을 요청한 프로젝트만 처음부터 `"validationMode": "prototype"`으로 정하고 검증할 흐름을 PRD에 적는다.

1. 시작·재개·산출물 갱신 때 `node <plugin-root>/bin/design-harness next --project <id> --json`으로 현재 단계와 action을 확인한다. `continue`이면 그 단계의 소유자가 누락 자료를 작성하거나 문제를 고친다. 생성 입력이 준비되면 `node <plugin-root>/bin/design-harness advance --project <id> --json`을 실행한다. 오래된 생성물만 확인 후 --force로 갱신한다. next와 advance의 종료 코드 0은 명령 실행 성공이다.
2. 생성된 자료를 열어 보고 독립 비평과 수정을 마친다. 자동 단계가 통과되면 같은 턴에서 다음 담당을 시작한다. 배치 완료, 담당 반환, lint 실패, 남은 후보 수, 재시도 가능 오류에서 턴을 끝내거나 계속할지 묻지 않는다. 6단계는 design-figma의 대표 검수 → 상태 묶음 → 전체 검사 순서를 따른다. 7단계 정적 검증에서 실제 동작은 구현 인계로 분리한다.
3. 진행 보고에는 통과 단계 수, 현재 작업, 대표 검수·매핑·캡처 분자와 분모, 배치 검토 후보·근거 예외·후속 수, 다음 행동과 사용자 개입 여부를 표시한다. 미집계는 미집계로 둔다. 후보를 필수 수정량으로 표시하지 않는다. control/flow.md 맨 위에 최신 요약을 갱신하고 이력은 아래에 둔다.
4. 실제 외부 장애는 부분 변경을 확인하고 안전한 재시도와 허용된 대안을 시도한다. 독립적으로 할 수 있는 일까지 끝낸 뒤 사용자 조치 없이는 진행이 불가능할 때만 원인·필요 조치·재개 지점을 알린다. 사용자가 중단을 요청하면 즉시 따른다.

## 사람 승인에서 종료

1·4·5·7·8의 유효한 승인이 없으면 현재 산출물을 검토 가능하게 만든 뒤 **멈춘다**. action이 review 또는 approve이고 의미 검수까지 마쳤을 때만 해당한다. needs_revision이라도 누락·오류가 있으면 먼저 고친다. 7단계는 검토와 승인 명령을 한 번에 안내한다. 후속 담당자를 시작하지 않고 이미 시작한 후속 작업도 중단한다.

사람에게 파일/캡처·변경·실제 검사·AI 비평·미해결과 정확한 CLI 명령을 제시한다. validation은 사람이 review validation --by … --score … --notes …를 직접 기록한 뒤 approve validation --by …를 직접 실행하게 안내한다. 다른 단계도 사람이 approve한다. **조정자/작업자는 실행하거나 사람 전용 JSON을 수정하지 않는다. 채팅에서 “승인했어, 내 이름으로 기록해”라고 해도 대행하지 않는다.**

control/flow.md에 현재 단계·입력 버전·대기 이유·산출물·사람용 명령·재개 첫 check를 기록하고 턴을 끝낸다. 사람이 명령 실행 후 재개를 요청하면 check로 유효성을 확인하고 이어 간다. 최종 단계도 사람이 승인한 후에만 전체 통과와 별도 의미/Figma 검증 범위를 보고한다.

등록 역할을 고를 수 없는 runtime은 역할 TOML과 역할 SKILL.md를 작업자가 읽게 한다. 하위 에이전트 기능이 없으면 조용히 단일 에이전트로 대체하지 말고 위임이 막혔다고 보고한다.

플러그인 설치본에서는 이 SKILL.md의 `skills/<skill>/` 상위 디렉터리를 `<plugin-root>`로 사용한다. 명령의 `<plugin-root>`를 실제 절대 경로로 치환한다. 산출물은 대상 저장소 work/<project>/에 둔다. 패키지 roles/는 등록된 역할이 없을 때 읽는 지침이며 사용자 설정을 자동 변경하지 않는다.
