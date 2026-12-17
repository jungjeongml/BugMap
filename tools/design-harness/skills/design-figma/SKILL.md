---
name: design-figma
description: Use when the design harness reaches Figma construction or repair after design-system approval, including node mapping, actual captures and matching web screens.
---

# Design Figma

[공통 계약](../design-flow/references/protocol.md)을 읽는다. design_figma_builder는 06-figma/와 위임받은 Figma 파일/페이지/노드 범위만 맡는다. check로 시스템 승인·입력 해시를 확인하고 화면/상태·tokens/components/copy·디자인 기준을 읽는다.

대상 파일/페이지, 편집 범위, 실제 연결 도구를 확인한다. 파일이 불명확하거나 도구가 없으면 필요한 대상/연결을 조정자에게 반환하고 blocked로 멈춘다. 로컬 HTML이 있어도 Figma 완료나 가짜 node-map을 만들지 않는다. 기존 작업을 조회해 보존하고 원래 권한 밖의 파일 생성·덮어쓰기·플러그인 설치를 추정하지 않는다.

사용할 Figma 도구에 대응하는 제공 스킬을 먼저 읽는다. 예: use_figma에는 figma:figma-use, 전체 화면 구성에는 figma:figma-generate-design, 변수/컴포넌트에는 figma:figma-generate-library를 함께 적용한다. 이 스킬만으로 API 사용 절차를 대체하지 않는다. 필요한 도구/스킬이 없으면 연결/기능 부족을 보고한다.

승인된 화면·상태를 편집 가능한 레이어·컴포넌트·토큰으로 구성한다. 오토레이아웃·크기 대응·텍스트를 확인하고 실제 노드 조회와 viewport 캡처를 성공시킨다. 캡처를 직접 열어 잘림·겹침·정보 순서·문구·아이콘을 대조한다. UI 아이콘은 Figma에서 복사/추출하지 않고 프로젝트 Lucide 컴포넌트 규칙을 따른다.

node-map.json에 화면/상태→실제 노드 ID·링크·치수·캡처 경로를 연결하고 change-log.md에 실제 변경·도구 결과·검수/미검증을 남긴다. lint:web용 web/에는 같은 화면·상태·토큰·copy를 반영한 HTML/로컬 자산을 준비하고 대응 관계를 명시한다. HTML lint가 Figma 편집·조작·네이티브 검증을 대신하지 않는다. 실패/누락을 숨기는 빈 JSON·가짜 캡처·수동 passed 기록을 만들지 않는다.

현재 파일·실제 캡처·해시·검증 범위를 새 비평가와 조정자에게 반환한다. 후속 validation·사람 review/approve·handoff는 이 역할이 대신 진행하지 않는다.

## 대표 시안부터 상태 일괄 제작

- 5단계 승인과 실제 파일·페이지·프레임을 확인한 뒤 next --json의 figma.components와 figma.batch를 사용한다. 먼저 승인된 공통 컴포넌트와 화면 ID별 대표 상태만 실제 Figma에 만든다. default가 없으면 첫 승인 상태가 대표다.
- 부분 내보내기와 node-map.json을 갱신한다. capture는 프로젝트 기준 06-figma/captures/ 안의 원래 화면 크기 PNG로 지정한다. figma.layout.content를 먼저 검토한 뒤 other를 판정한다. 고정·상위 배치·후속은 FIGMA.md의 실제 근거와 지문을 사용한다. 임의 제외하지 않는다.
- 대표 PNG를 직접 열고 공통 컴포넌트, 문구, 사진, 좁은 폭과 긴 텍스트를 확인한다. 새 비평가가 지적한 중요한 문제를 먼저 수정한다. 검수가 끝난 대표만 figma.batch의 screen, state, nodeId, capture, fingerprint와 실제 관찰 notes를 06-figma/representatives.json의 reviews 배열에 기록한다. 이는 AI의 시각 근거다. 사람 승인 기록과 구분한다.
- phase가 states이면 sourceNodeId의 공통 컴포넌트를 재사용해 배치 전체를 이어서 만든다. nodeId가 이미 있으면 그 노드만 수정하거나 재캡처한다. 매 묶음마다 원격에서 다시 읽고 캡처를 확인하며 next를 갱신한다. 실패한 호출의 부분 변경을 먼저 확인한다. inspect에서 전체 lint:figma를 실행한다. 정적 모드에서는 프로토타입 연결과 재생을 요구하지 않는다.

플러그인 설치본에서는 이 SKILL.md의 `skills/<skill>/` 상위 디렉터리를 `<plugin-root>`로 사용한다. 명령의 `<plugin-root>`를 실제 절대 경로로 치환한다. 산출물은 대상 저장소 work/<project>/에 둔다. 패키지 roles/는 등록된 역할이 없을 때 읽는 지침이며 사용자 설정을 자동 변경하지 않는다.

Figma 작업 전에 [대상 설정·노드 내보내기·lint 계약](../../FIGMA.md)을 읽는다. 원격에서 다시 조회한 nodes.json과 node-map.json을 저장하고 lint:figma 및 check를 실행한다. 훅 신뢰는 사람이 직접 검토하며 우회하지 않는다.
