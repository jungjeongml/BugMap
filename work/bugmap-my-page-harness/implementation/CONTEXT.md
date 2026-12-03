# 마이 페이지 수정 컨텍스트

## 2026-12-04 — 실시간 Figma 확인 누락

**상태** `blocked` · 실시간 연결 및 구현 승인 대기

- 기대 동작은 수정 전 Figma 데스크톱의 Cursor MCP Plugin으로 BugMapHarness 원본 화면을 확인하고, 사용자가 로컬에서 수정 범위를 승인하는 것이다.
- 이전 `feat/my-page` 구현은 실시간 연결에 실패한 상태에서 저장소의 핸드오프, 노드 매핑과 Figma 캡처를 바탕으로 진행됐다. 저장된 캡처를 직접 확인했고 모의 API의 브라우저 동작을 검증했으나, 현재 Figma 문서와의 일치는 미검증이다.
- 마지막으로 사용자 지정 채널 연결을 재시도했으나 도구가 `MCP tool call requires approval, but approval policy is never`를 반환했다. 이 실패로 라이브 관찰 기록과 구현 승인 요청은 생성하지 않았다.
- 영향 범위는 `feat/my-page`의 미커밋 구현이다. 마이 목록, 닉네임 편집, 기록 행 및 지도 탐색 연결을 우선 대조한다. 서버 계약과 기존 검증 범위는 [구현 계획](../../../docs/superpowers/plans/2026-12-04-my-page.md)과 [진행 기록](../../../memory/progress.md)을 참고한다.
- 원본은 [마이 페이지 HANDOFF](../08-handoff/HANDOFF.md), [전체 프레임 매핑](../06-figma/node-map.json), [내 기록 기본](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=202-3989), [내 기록 다건](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=202-4950), [닉네임 수정](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=202-4583)이다.
- 재개 시 현재 사용자 지정 채널로 연결해 파일·페이지·영향받는 프레임을 라이브 조회한다. 기존 구현과의 차이를 파악하고 수정 범위의 `implementation-request`를 만든다. 사용자가 직접 `implementation-approve`를 실행하고, 라이브 재확인 및 `implementation-check`가 통과한 다음 화면을 수정한다.
