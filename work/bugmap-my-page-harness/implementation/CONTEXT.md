# 마이 페이지 수정 컨텍스트

## 2026-12-04 — 구현 하네스 첫 적용

- 디자인 하네스의 핸드오프를 유지하고 제품 승인 명령을 `npm run implementation-harness -- …`로 이동했다. 요청 `21d68372-7d75-4ce6-bf1f-23d6057560a7`의 기존 승인 파일을 사용해 라이브 프레임 17개를 새 CLI에서 재검사했고 `ready`를 확인했다.
- 실행 중인 웹 프록시에서 `probe-my-page`가 세 경로의 인증 응답을 확인했다. 격리 PostGIS 계정으로 실제 Expo 웹 번들과 서버를 연결한 Chromium 검증에서 채집 건수와 실제 기록 표시, 닉네임 저장·새로고침 후 유지를 확인했다. 두 목록 탭은 현재 화면에 없어 별도 수용 검증이 실패한다.
- 구현 하네스의 보호 훅을 로컬에 설치했다. 브라우저 수용 검사는 `npm run test:my-page-browser`로 재현한다. 마이 페이지 제품 완료 조건과 GitHub 필수 검사 도입 절차는 [구현 하네스](../../../tools/implementation-harness/README.md)에 둔다.

## 2026-12-04 — 웹 재검증 및 커뮤니티 탭 승인 대기

**상태** 로컬 서버 교체 완료 · 커뮤니티 포함 수정 요청 `21d68372-7d75-4ce6-bf1f-23d6057560a7` 승인 대기

- 사용자가 웹에서 마이 화면의 `내 커뮤니티 글` 탭 누락, 채집 건수 `—`, 닉네임 저장 실패를 보고했다. 이전 수용 확인은 P1과 모의 API로 한정했다. 인계서의 커뮤니티 노출 조건을 적용하면서 두 탭을 보여 주는 Figma 메인 화면과 실제 웹 서버 버전을 함께 검증하는 절차가 빠졌다.
- 웹 프록시가 연결한 로컬 API는 새 빌드 전에 시작된 프로세스였다. `POST /v1/auth/web/nickname/edit`는 API와 웹 양쪽에서 404를 반환했다. 이 버전의 내 기록 응답에는 `counts`가 없으며 앱은 확인하지 못한 집계를 `—`로 표시한다. 같은 포트로 최신 빌드를 재시작한 뒤 API 헬스와 프록시의 기록·닉네임 인증 응답을 확인했다. 실제 사용자 로그인 세션에서 다시 불러온 결과는 미확인이다.
- 로컬 PostgreSQL 연결로 서버 테스트 43개 통과, 미디어 환경 변수가 필요한 1개 건너뜀을 확인했다. 본인 기록 유형별 총계와 쿠키 인증 닉네임 저장 및 세션 조회 검사가 포함된다.
- 라이브 프레임 전체 17개를 읽고 소유자 기준의 자유게시글·분양 목록과 상세를 포함하는 새 요청을 발급했다. 저장소에는 Prisma 모델이 있으며 두 테이블의 배포 마이그레이션과 조회 API는 아직 없다. 사용자가 로컬에서 `npm run design-harness -- implementation-approve --project bugmap-my-page-harness --request 21d68372-7d75-4ce6-bf1f-23d6057560a7 --by "승인자 이름"`을 실행하면 동일 채널에서 재조회하고 `implementation-check` 후 구현한다.

## 2026-12-04 — P1 시안 차이 수정 및 검증

- 로컬 승인 이후 BugMapHarness `Page 1`의 대상 프레임 12개를 다시 읽었다. 관찰 기록의 프레임 해시가 승인 요청과 일치했고 `implementation-check`가 `ready`를 반환했다.
- 첫 기록 조회에 Figma 크기와 위치를 따른 스켈레톤을 표시한다. 닉네임 폼의 포커스·오류·재시도 상태를 맞추고, 저장 성공 알림을 상단에 배치해 좁은 화면에서도 목록 위치를 유지한다. 중복 또는 요청 실패 응답은 해당 정규화 값에 연결했다.
- 모의 API를 사용한 Chromium 390×844와 320×700에서 로딩, 오류 및 재시도, 빈 목록, 다섯째 행 28px 노출, 닉네임 검증 및 저장, 취소·저장 후 스크롤 보존을 확인했다. 편집 중에도 성공 알림의 `aria-live` 요소가 DOM의 숨김 영역 밖에 유지되는 것을 확인했다. 앱·하네스 테스트 116개와 로컬 PostgreSQL·미디어 서버 테스트 44개, 타입·OpenAPI 검사와 웹·iOS·Android 번들 생성이 통과했다.
- 실기기 키보드·스크린 리더와 실제 로그인 세션에서의 앱 사용 검증이 남아 있다.

## 2026-12-04 — 라이브 조회 및 수정 승인 요청

**상태** `awaiting_approval` · 요청 `38b0ff27-1db2-4131-b0bd-6a2195ef4a42`

- Cursor Talk to Figma로 사용자 지정 채널에 연결했다. 라이브 응답에서 BugMapHarness 문서명, `Page 1`의 `0:1`, 인계서에 등록된 마이 프레임 17개의 노드와 390×844 캡처를 확인했다. 브리지가 파일 키를 반환하지 않아 문서명·페이지 ID·노드 매핑을 대조했다. [프레임 매핑](../06-figma/node-map.json)
- 내 기록 5개와 닉네임 수정·저장 성공 7개를 승인 범위로 삼았다. 기존 코드와 보관된 390×844 모의 API 웹 캡처를 대조해, 내 기록 로딩 스켈레톤 누락, 닉네임 편집 웹 포커스 링, 저장 성공 알림 위치를 수정 후보로 확인했다. P2 커뮤니티 글 5개는 참고로 검토했다. 실제 데이터와 기기에서의 동작 검증은 남아 있다.
- 하네스 8단계가 통과했다. 라이브 노드 트리 해시를 `control/implementation/observation.json`에 저장했고 `implementation-request`에서 `awaiting_approval`을 확인했다.
- 사용자가 BugMap 루트에서 `npm run design-harness -- implementation-approve --project bugmap-my-page-harness --request 38b0ff27-1db2-4131-b0bd-6a2195ef4a42 --by "승인자 이름"`을 실행한 후 재개한다. 같은 채널의 대상 12개를 다시 읽고 관찰 기록을 갱신한 뒤 `implementation-check`가 `ready`를 반환하면 수정한다.

## 2026-12-04 — 실시간 Figma 확인 누락

**상태** `blocked` · 실시간 연결 및 구현 승인 대기

- 기대 동작은 수정 전 Figma 데스크톱의 Cursor MCP Plugin으로 BugMapHarness 원본 화면을 확인하고, 사용자가 로컬에서 수정 범위를 승인하는 것이다.
- 이전 `feat/my-page` 구현은 실시간 연결에 실패한 상태에서 저장소의 핸드오프, 노드 매핑과 Figma 캡처를 바탕으로 진행됐다. 저장된 캡처를 직접 확인했고 모의 API의 브라우저 동작을 검증했으나, 현재 Figma 문서와의 일치는 미검증이다.
- 마지막으로 사용자 지정 채널 연결을 재시도했으나 도구가 `MCP tool call requires approval, but approval policy is never`를 반환했다. 이 실패로 라이브 관찰 기록과 구현 승인 요청은 생성하지 않았다.
- 영향 범위는 `feat/my-page`의 미커밋 구현이다. 마이 목록, 닉네임 편집, 기록 행 및 지도 탐색 연결을 우선 대조한다. 서버 계약과 기존 검증 범위는 [구현 계획](../../../docs/superpowers/plans/2026-12-04-my-page.md)과 [진행 기록](../../../memory/progress.md)을 참고한다.
- 원본은 [마이 페이지 HANDOFF](../08-handoff/HANDOFF.md), [전체 프레임 매핑](../06-figma/node-map.json), [내 기록 기본](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=202-3989), [내 기록 다건](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=202-4950), [닉네임 수정](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=202-4583)이다.
- 재개 시 현재 사용자 지정 채널로 연결해 파일·페이지·영향받는 프레임을 라이브 조회한다. 기존 구현과의 차이를 파악하고 수정 범위의 `implementation-request`를 만든다. 사용자가 직접 `implementation-approve`를 실행하고, 라이브 재확인 및 `implementation-check`가 통과한 다음 화면을 수정한다.

## 2026-12-04 — 구현 화면과 Figma 디자인 차이 제보

**상태** `blocked` · 라이브 연결 권한 대기

- 사용자가 마이 페이지가 Figma와 다르게 보인다고 보고했다. 기대 결과는 BugMapHarness 원본과 일치하는 마이 페이지이며, 차이가 난 구체적인 요소는 라이브 원본과 앱 화면을 함께 확인해야 한다.
- 구현 기준 커밋은 `565d7a1`, 승인 하네스 커밋은 `8a5c223`이다. 기존 디자인 하네스 8단계는 통과했다.
- 직전에 사용자가 지정한 채널로 `join_channel`을 실행했으나 `MCP tool call requires approval, but approval policy is never`로 거부됐다. 시안 대조, 라이브 관찰 기록, 구현 승인 요청은 대기 중이며 이 점검에서 제품 코드는 수정하지 않았다.
- 재개 조건은 Cursor MCP 호출이 가능한 세션과 Figma 데스크톱의 현재 채널이다. 연결 후 라이브 프레임과 앱 화면을 같은 화면 크기와 상태에서 대조해 차이를 기록하고, 해당 범위의 로컬 승인 요청을 발급한다.
- 후속 확인에서 사용자 캡처로 Figma 플러그인이 포트 `3055`의 WebSocket 서버에 접속했고, 서버 로그에 새 채널 참가 클라이언트가 1개로 표시된 것을 확인했다. Codex의 새 채널 참가 요청은 동일한 세션 승인 오류로 차단됐다. Figma 앱과 WebSocket 서버 사이의 접속은 확인됐으며 Codex 도구의 채널 참가는 대기 중이다.

## 2026-12-10 — 두 탭 구현 재개 전 승인

- `feat/my-page`의 `59d7c0e`에서 PR #3의 Chromium 검사가 `마이 목록 탭 누락`으로 실패했다. 현재 마이 화면에는 `내 기록` 제목만 표시된다. [CI 검사](https://github.com/jungjeongml/BugMap/actions/runs/48474055541/job/148905159909)
- 기존 승인 채널은 응답하지 않았다. 현재 Cursor Talk to Figma 연결에서 BugMapHarness Page 1의 마이 프레임 17개를 실시간 조회했으며 기존 승인에 기록된 17개 해시와 모두 일치했다. 채널이 달라져 새 구현 요청 `54b7c488-0b92-4f82-8b34-e3213b800175`을 생성했다.
- 사용자가 로컬에서 구현을 승인하면 같은 채널로 17개를 다시 조회하고 `implementation-check`의 `ready`를 확인한다. 이후 기존 기록 목록과 새 본인 글 조회를 두 탭에 연결하고, 조회 상태와 탭별 스크롤을 검증한다.

## 2026-12-10 — 두 탭 구현과 로컬 검증

- 요청 `54b7c488-0b92-4f82-8b34-e3213b800175`의 승인 후 Figma 17개 프레임을 다시 읽었고 구현 검사가 `ready`였다. `feat/my-page`에서 내 기록이 기본으로 열리고 내 커뮤니티 글 탭이 실제 로그인 계정의 자유글과 분양글을 조회하도록 구현했다. 조회 실패, 재시도, 페이지 이동과 글 상세를 연결했다.
- 생성 계약과 타입 검사가 통과했다. 검토용 테스트 DB 준비 코드를 적용한 로컬 PostGIS 환경에서 서버 테스트 46개와 기존 Chromium 수용 검사가 통과했다. 추가 Chromium 검증에서 두 긴 목록의 탭별 스크롤 복귀와 글 상세에서 목록으로 복귀하는 동작을 확인했다. 구현 테스트 74개도 통과했다.
- [PR #6](https://github.com/jungjeongml/BugMap/pull/6)은 테스트 DB에 마이그레이션 전체를 적용하고, [PR #7](https://github.com/jungjeongml/BugMap/pull/7)은 개발 웹의 내 글 GET 경로만 프록시에 추가한다. 두 보호 변경이 원격에 반영되면 기능 변경과 합쳐 PR #3에서 다시 확인한다. 실기기와 배포 환경은 미검증이다.
