# BugMap 구현 하네스

디자인 하네스는 Figma, 디자인 산출물·리뷰·핸드오프를 담당한다. 구현 하네스는 제품 범위와 수용 기준, 화면 구현 승인, 변경 보호, 실제 실행 환경 검증을 담당한다. 디자인 작업이 없는 변경도 기능 수용 기준과 구현 검사는 적용한다.

## 화면 구현 승인

이 명령들은 디자인 하네스의 8단계 승인 이후, 제품 화면 코드를 작성하거나 수정하기 전에 실행한다. 작업마다 `--project`와 사용자 지정 채널을 명시한다.

1. **에이전트**가 데스크톱의 Cursor MCP Plugin에 연결한다. `join_channel` 다음에 `get_document_info`로 대상 페이지를 확인하고 `get_node_tree`로 작업 대상 프레임을 모두 읽는다. 실제 프레임의 캡처도 확인한다. 대상이 다르거나 연결·조회에 실패하면 요청을 만들지 않고 중단한다.
2. **에이전트**가 라이브 조회 결과를 프로젝트 기준 `control/implementation/observation.json`에 저장하고 요청을 생성한다. `--scope`에는 변경할 화면, 상태 및 연동 API를 명시한다.

   ```sh
   npm run implementation-harness -- implementation-request --project <프로젝트> --scope "<작업 범위>" --channel <채널> --evidence control/implementation/observation.json --json
   ```

3. **사용자**가 에이전트가 제시한 범위·프레임·요청 ID를 확인하고 BugMap 루트 터미널에서 직접 승인한다. 에이전트는 이 명령을 실행하거나 승인 파일을 직접 작성하지 않는다.

   ```sh
   npm run implementation-harness -- implementation-approve --project <프로젝트> --request <요청-ID> --by "<승인자>"
   ```

4. **에이전트**가 같은 채널로 파일·페이지·프레임을 다시 조회하고 관찰 기록을 새로 저장한 후 검사한다.

   ```sh
   npm run implementation-harness -- implementation-check --project <프로젝트> --request <요청-ID> --channel <채널> --evidence control/implementation/observation.json --json
   ```

`status: "ready"`와 종료 코드 0일 때 구현한다. 검사는 읽기 전용이다. 관찰은 최근 15분 내 실제 조회여야 하며, 검사에 쓰는 관찰 시간은 승인 시각보다 이후여야 한다. 요청과 승인 JSON은 프로젝트의 `control/implementation/<요청-ID>/`에 보관하며 Git에서 제외한다.

관찰 JSON의 필드는 다음과 같다.

| 필드 | 값 |
| --- | --- |
| `source`, `channel`, `observedAt` | `cursor-talk-to-figma`, 실제 연결 채널, 마지막 프레임 조회를 마친 ISO 8601 시각 |
| `fileKey`, `documentName`, `pageId`, `pageName` | 라이브 문서와 페이지 정보. 브리지가 키를 반환하지 않으면 `fileKey`는 `null`이며 구성된 이름·페이지 ID가 일치해야 한다. |
| `frames` | 작업 범위의 모든 프레임. 항목은 `nodeId`, `name`, `sha256`을 가진다. 노드 ID는 `06-figma/node-map.json`과 일치해야 한다. 해시는 각 라이브 노드 트리에서 도구 응답 봉투와 조회 시각을 제외하고 객체 키를 재귀 정렬한 JSON의 SHA-256이다. 배열 순서와 실제 디자인 속성은 유지한다. |

CLI는 로컬 관찰 기록의 형식과 신선도, 핸드오프 및 요청 해시, 승인과 다시 조회한 대상의 일치를 확인한다. MCP 서버에는 직접 접속하지 않으며 승인자의 운영체제 신원이나 제품 파일 쓰기 권한을 제어하지 않는다. 따라서 라이브 호출이 실패하면 관찰 기록을 만들거나 갱신하지 말고 [저장소 작업 규칙](../../AGENTS.md)에 따라 차단 상태를 남긴다.

화면 승인 명령은 기존 디자인 CLI에서 구현 CLI로 옮겼다. 기존 요청·승인 파일과 ID를 유지하며, 재개할 때는 같은 대상을 라이브로 조회해 새 CLI에서 검사한다.

## 검증 보호

- `npm run install:implementation-hook`으로 Git의 로컬 훅 디렉터리에 설치한다. 기존 훅과 사용자 지정 훅 경로는 보존한다. 그런 환경에서는 기존 훅에 가드를 연결한다. 훅은 `origin/main`의 가드가 있으면 해당 버전을 사용하고, 없으면 설치 당시 로컬 사본을 사용한다. 코딩 작업에서 보호 경로를 수정·삭제·이동·추가하면 커밋이 차단된다. 일반 제품 코드와 보호 경로 밖의 새 단위 테스트는 커밋할 수 있다.
- 보호 경로에는 채택된 API·브라우저 수용 테스트, 테스트 지원 코드, 구현 하네스, CI 및 실행 설정이 포함된다. 기준 변경은 별도 PR에서 필요한 이유와 이전·이후 검증 결과를 제시하고 관리자가 검토한다. 개발 작업에서 기준을 다시 생성하거나 가드를 끄지 않는다.
- GitHub에서 `implementation/protected-verification`은 기준 브랜치 워크플로가 만든 커밋 상태다. 기준 커밋의 가드만 실행하고 PR 커밋은 Git 데이터로만 읽는다. 코드·브라우저 테스트는 읽기 전용 토큰을 쓰는 `Product tests`에서 별도로 실행한다. 워크플로와 CODEOWNERS도 보호 대상에 포함한다.
- 최초 도입은 아직 기준 가드가 없는 `main`에 관리자가 검증 기준을 리뷰해 올리는 단계다. 이후 샘플 PR에서 두 상태가 실제로 확인되면, `main` 보호에 PR 및 CODEOWNERS 리뷰, 최신 기준 브랜치 조건, `implementation/protected-verification`과 `Product tests` 필수 검사를 추가한다. GitHub의 `pull_request_target` 실행 정책이 해당 워크플로를 허용하고, PR 작성자와 별도로 리뷰할 권한이 있는 코드 소유자가 필요하다. 같은 저장소에서 워크플로를 바꿀 권한이 있는 기여자에 대해서는 CODEOWNERS 리뷰가 필수다. [GitHub Actions 실행 정책](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#setting-the-permissions-of-the-github_token-for-your-repository)
- 의도적인 검증 기준 갱신은 일반 기능 변경과 분리한다. 보호 경로를 포함한 PR은 로컬 훅과 원격 가드가 실패시키므로, 검증 근거를 검토한 관리자가 저장소 규칙에 허용된 별도의 우회 권한으로 기준 변경만 반영한다. 이 권한은 구현 에이전트에 부여하지 않는다.

## 개발용 웹 프록시 경로 추가

1. 서버에서 인증과 권한 검사를 구현하고 [OpenAPI](../../openapi/bugmap.json)에 반영한다. 프록시는 계약을 검사하며 서버 인증을 대신하지 않는다.
2. 기능 브랜치에서 [경로 목록](../../openapi/web-proxy.routes)에 필요한 메서드와 경로를 한 줄씩 추가한다. 예를 들어 게시글 조회 계약을 추가했다면 `GET /v1/posts`와 `GET /v1/posts/{id}`를 각각 등록한다. 기존 항목의 삭제·교체와 중복은 허용하지 않는다.
3. 두 파일을 함께 스테이징하고 `node tools/implementation-harness/guard.mjs --staged`와 `npm run test:implementation`을 실행한다. 실행 중인 Metro는 재시작한다. 커밋 훅은 인덱스를, CI는 PR 커밋을 기준 브랜치의 가드로 검사한다.

- 허용 메서드는 GET, POST, PUT, PATCH, DELETE다. 경로는 `/v1/` 아래 소문자 영숫자와 하이픈으로 구성한다. `auth`, `admin`, `internal` 최상위 경로와 임의 정규식, 와일드카드, 쿼리 문자열은 등록할 수 없다. 실제 요청의 쿼리는 그대로 전달한다.
- 경로 변수는 필수 UUID 문자열인 `{id}` 또는 `{postId}` 같은 이름만 허용한다. 기존 내 글 상세의 `{kind}`만 별도로 두 종류를 허용한다. 각 작업은 지정된 세션 쿠키 인증을 지원해야 하며 익명 접근을 허용할 수 없다.
- 인증 경로, 대상 호스트·포트 규칙, 전달 헤더, 타임아웃, 경로 문법, 검사 코드 및 테스트 변경은 별도 검증 기준 검토가 필요하다. [Metro 설정](../../metro.config.js)과 [가드](guard.mjs)는 같은 검사 함수를 사용한다.

## 마이 페이지 첫 적용

| 수용 조건 | 검사 |
| --- | --- |
| 웹 프록시가 실행 중인 서버의 기록 조회 및 닉네임 수정 경로에 연결된다. | 실제 URL 대상 `probe-my-page`. 미인증 JSON 401을 확인하며 이전 서버의 404, HTML 대체 응답 및 통신 실패를 차단한다. |
| 로그인한 사용자가 자신의 모든 관찰·채집 집계를 받고 닉네임 저장 후 재조회할 수 있다. | PostgreSQL과 웹 쿠키를 사용하는 [API 수용 테스트](../../server/test/my-page.acceptance.test.mjs). |
| 브라우저에서 실제 채집 기록과 집계, 닉네임 저장·새로고침, 내 기록·내 커뮤니티 글 탭 선택을 확인한다. | 실제 Expo 웹 번들, 임시 PostGIS 스키마와 테스트 계정을 사용하는 [Chromium 수용 테스트](../../server/test/my-page.browser.mjs). 인증·탐색·공통 API의 영향도 검사하도록 Product tests에서 항상 실행한다. |
| 본인 커뮤니티 글을 조회하고 상세에서 돌아와 원래 탭, 조회 상태와 스크롤 위치를 유지한다. | 커뮤니티 구현 PR의 수용 검증으로 추가한다. 현재 제품에는 커뮤니티 탭이 없어 브라우저 검사가 실패한다. |

```sh
npm run test:implementation
npm run implementation-harness -- probe-my-page --web http://localhost:8081
AUTH_TEST_DATABASE_URL=postgresql://bugmap:bugmap_local@127.0.0.1:55432/bugmap npm run test:my-page-browser
```

로컬 DB는 `docker compose up -d --wait db`로 준비한다. Chromium은 설치 경로를 자동 탐색한다. 다른 경로는 `DESIGN_HARNESS_BROWSER`로 지정한다. 서버 테스트 계정과 스키마는 조작 검증을 위해 잠시 만들고 종료 시 제거한다.

기능 완료를 기록하기 전에 필수 수용 조건을 모두 확인하고, 변경 후보 SHA, 실제로 실행한 주소·환경, 검사 결과와 미검증 상태를 남긴다. 프록시 검사 통과만으로 로그인 흐름을 완료 처리할 수 없다. 브라우저의 실패·건너뜀이나 필수 실행 환경 불일치는 열어 둔다. 기기 전용 변경은 해당 기기에서 별도 검증한다.
