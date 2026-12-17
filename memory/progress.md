# 진행 기록

## 2026-11-09 — 작업 규칙 설정

- 완료: 루트 `AGENTS.md`에 기준 문서의 역할, 작업·검증 원칙, 완료 기록 규칙을 작성했다.
- 산출물: [AGENTS.md](../AGENTS.md).
- 검증: `docs/PRD.md`, `docs/DESIGN.md`, `docs/TDD.md`와 이 기록 파일의 존재를 확인하고 규칙의 참조 경로를 검토했다. 문서 변경으로 실행 테스트는 해당하지 않는다.
- 남은 일: 구현이 시작되면 실제 실행·테스트 명령을 확정해 문서화한다.

## 2026-11-09 — 발견 지도 디자인 기준 반영

- 완료: `docs/DESIGN.md`에 메인 / 발견 지도 화면의 지도 전용 색상, 전체 지도·하단 검색 패널 구성, 조작부, 마커·현재 위치, 5개 내비게이션 항목을 추가했다. 작은 필터 탭 제외와 시안·구현 범위의 차이도 명시했다.
- 산출물: [DESIGN.md](../docs/DESIGN.md), 기준 [화면 캡처](../design/main-map/4:150.png). Figma 기준 노드: `4:150`.
- 검증: 저장된 화면 캡처를 시각적으로 확인하고 지도 생성 소스·PRD와 대조했다. 문서 내 로컬 참조 경로와 추가 색상 값도 확인했다. 이번 작업에서는 Figma 화면을 수정하지 않았다.
- 남은 일: 구현 시 10px 보조 문구 크기와 시스템 아이콘을 공통 규칙에 맞추고, 확장 패널·키보드·검색 결과·권한·오류 상태를 별도로 설계한다.

## 2026-11-09 — 발견·채집 기록 작성 화면 디자인

- 완료: 로컬 Figma `BugMap`의 메인 오른쪽에 `03 · 발견·채집 기록 / 모바일`(390×844, `13:433`)과 `전체 펼침`(390×1432, `12:235`)을 추가했다. 사진 촬영·첨부, 곤충명·관찰/채집, 위치·공개 범위, 발견 날짜·시간, 관찰 글, 비활성 저장 버튼을 편집 가능한 레이어로 구성했다.
- 산출물: [모바일 캡처](../design/record-entry/13:433.png), [전체 캡처](../design/record-entry/12:235.png), [디자인 기준](../docs/DESIGN.md). 기존 메인·로그인 화면은 유지했다.
- 검증: 최종 두 캡처를 시각적으로 확인해 정렬·여백·텍스트 잘림과 폼 순서를 검수했다. Figma 구조 조회로 프레임 크기와 텍스트·프레임·도형 구성을 확인했다. 지도 배경만 기존 이미지를 재사용했다. 앱 코드 변경은 없어 실행 테스트는 해당하지 않는다.
- 남은 일: 메인에서의 프로토타입 연결·실제 스크롤 및 입력 기능은 미구현이다. 첨부 후 상태·선택기·키보드·권한/오류·입력 완료 상태는 후속 설계 대상이다. 사진 한도·위치 공개 기본값과 해상도는 기존 미결정으로 유지한다.

## 2026-11-09 — Expo 초기 설정·선택 로그인 화면 코드 작성

- 완료: Expo·React Native·TypeScript 설정 파일과 로그인 화면 코드를 작성했다. 사용자 선택 프레임 `2:3`을 기준으로 브랜드·소개 카드·소셜 버튼·보조 동작·안내를 구성했다. 최초 구현은 Figma 아이콘을 내보냈으나, 2026-11-09 규칙 변경으로 제거하고 Lucide 컴포넌트로 교체했다. 원본 Figma의 임시 복제본은 삭제했다.
- 산출물: [README](../README.md), [앱 진입점](../App.tsx), [로그인 화면](../src/features/auth/LoginScreen.tsx), [아이콘 연결](../src/features/auth/AppIcon.tsx), [소개 카드](../src/features/auth/FeatureCarousel.tsx), [Figma 참조 캡처](../design/login/reference/2:2.png), [계획·검증 기록](../docs/superpowers/plans/2026-11-09-login-screen.md). PRD·TDD·DESIGN의 현재 구현 상태와 시안 차이도 갱신했다.
- 검증: 자산 16개 파일·치수·참조 검사 통과. TS/TSX 6개 문법 변환 진단 0개, JSON 4개 구문 확인. 별도 정적 코드 리뷰에서 페이지 표시 버튼의 작은 터치 영역을 지적받아 44×44로 보정했다. 실제 화면 캡처는 Figma 참조만 있으며 앱 실행 결과가 아니다.
- 미완료: npm 온라인 설치는 `ENOTFOUND`, 오프라인 설치는 `ENOTCACHED`로 실패했다. 전체 타입 검사는 미설치 모듈·Expo 기본 설정을 찾지 못해 실패했고 웹 시작은 `expo: command not found`로 실패했다. 설치·lockfile·번들·네이티브/웹 실행·구현 캡처 검수는 미완료다. 네트워크 복구 후 README 명령으로 확인해야 한다. 인증·서버·이메일/비회원 이동·정책 연결은 사용자 요청대로 미구현이다.

## 2026-11-09 — Figma 아이콘 금지·Lucide 규칙 적용

- 완료: `AGENTS.md`에 공통 아이콘 출처 규칙을 추가하고 로그인 화면의 16개 Figma PNG 아이콘을 Lucide 컴포넌트로 교체했다. 소셜 버튼은 Lucide의 일반 메시지·검색·기기 아이콘을 표시한다. 사용하지 않는 PNG·출처 목록·검사 스크립트를 제거했다.
- 산출물: [AGENTS.md](../AGENTS.md), [아이콘 매핑](../src/features/auth/AppIcon.tsx), [로그인 화면](../src/features/auth/LoginScreen.tsx), [DESIGN.md](../docs/DESIGN.md), [TDD.md](../docs/TDD.md), [README](../README.md).
- 검증: 코드·문서에서 `assets/login` 참조가 남지 않았음을 검색으로 확인하고 `package.json` JSON 형식을 확인했다. 앱 화면 캡처와 타입 검사는 Lucide/Expo 의존성이 아직 설치되지 않아 실행하지 못했다. 오프라인 lockfile 동기화도 `ENOTCACHED`로 실패했다. `package-lock.json`은 있으나 새 Lucide 의존성은 반영되지 않았다.
- 남은 일: 네트워크 복구 후 의존성 설치, Expo 호환성·타입 검사·실행 캡처 확인.

## 2026-11-09 — Lucide 의존성 설치 시도

- 사용자가 `npm install`, `npx expo install --check`, `npm install lucide-react-native`를 완료했다고 알려 설치 상태를 다시 검증했다. `lucide-react-native@1.70.0`, `react-native-svg@15.16.1`을 확인했다.
- 검증: `npm run typecheck` 통과. `npm run export:web` 통과(웹 번들 2,266 모듈). `npm ls lucide-react-native react-native-svg --depth=0` 통과. `npx expo install --check`는 네트워크 비활성으로 로컬 호환성 표만 사용했고 SVG 15.16.0 권장과 15.16.1 설치 간 패치 차이를 알렸다. 이를 설치하려는 `npx expo install react-native-svg`는 registry DNS `ENOTFOUND`로 실패했다. 이후 사용자가 열어둔 앱 호스트 `http://127.0.0.1:8081`에 Ego Browser로 접속해 390px 화면을 검수하고 [구현 캡처](../design/login/implementation.png)를 저장했다. 17개 Lucide SVG의 렌더링과 두 번째 소개 인디케이터를 눌렀을 때 가로 스크롤되는 동작을 확인했다.
- 추가 변경: React Native 0.88의 `ScrollViewInstance` 타입 정의에 맞춰 소개 카드 ref 타입을 수정했다. 웹 번들과 타입 검사에 반영된 상태다.
- 남은 일: 온라인에서 Expo SVG 호환 패치 적용 후 `npx expo install --check` 재확인, 실제 기기 검증.

## 2026-11-09 — 웹 SVG accessible 속성 오류 수정

- 원인: `AppIcon`의 `accessible={false}`가 웹 SVG DOM으로 전달되어 React 개발 모드에서 비 boolean 속성 오류가 출력됐다. Ego Browser의 개발 콘솔에서 메시지를 확인했다. 앞선 화면 중심 검증에서 콘솔 오류를 놓쳤다.
- 변경: [AppIcon](../src/features/auth/AppIcon.tsx)에서 웹은 `aria-hidden`, 네이티브는 `accessible={false}`를 전달한다. README·TDD의 설치 및 검증 상태도 갱신했다.
- 검증: 타입 검사·웹 번들·Expo 의존성 검사 모두 통과. SVG 15.16.0 설치 확인. 개발 서버 새로고침 후 앱 콘솔 오류 0건, 렌더링된 SVG 16개 모두 `aria-hidden=true`, `accessible` DOM 속성 0개를 확인했다. [390×844 구현 캡처](../design/login/implementation.png)를 다시 저장하고 시각 검수했다.
- 남은 일: 실제 iOS·Android 기기 검증.

## 2026-11-13 — AI 디자인 하네스 플러그인 설계 문서

- 완료: [DESIGN.md](../docs/DESIGN.md)에 PRD → 리서치 → 화면 구조 → 와이어프레임 → 디자인 시스템 → 피그마 → 검증 → 핸드오프의 8단계 표를 추가했다. 각 단계의 파일·통과 조건·사람 승인 기본값, 사용하는 저장소의 `work/<프로젝트>/` 저장 계약, 상태·재개·재승인 규칙을 명시했다. 사용자 확정 사항과 설계 제안을 구분했다.
- 검증: 문서 검토 에이전트가 구현 계획을 막는 중요한 누락·모순이 없다고 확인했다. 8단계 표·열 구성, 기존 YAML 토큰과 곤충맵 디자인 본문 보존을 검사했고 `git diff --check`를 통과했다. 문서만 변경했으므로 앱 실행·화면 캡처 검증은 수행하지 않았다.
- 남은 일: 승인 정책 검토와 배포 플랫폼·실행 인터페이스·승인자 식별·Figma 도구·리서치 예산·재시도 정책 결정 후 플러그인 구현. 이번 작업에서는 코드·실행 산출물 폴더를 생성하지 않았다.
- 커밋 미완료: 요청에 따라 두 문서의 커밋을 시도했으나 현재 세션의 `.git` 읽기 전용 제한 때문에 `index.lock` 생성이 거부됐다. 문서 변경은 작업 폴더에 보존돼 있으며 Git 쓰기 권한이 있는 환경에서 커밋해야 한다.

## 2026-11-13 — 공통 디자인 지침과 개별 명세 분리

- 완료: [DESIGN.md](../docs/DESIGN.md)에는 공통 디자인 기준·토큰과 문서 안내만 남겼다. [메인 지도](../docs/screens/main-map.md), [기록 작성](../docs/screens/record-entry.md), [로그인](../docs/screens/login.md) 화면 명세와 [AI 디자인 하네스](../docs/design-harness.md)를 분리했다. 지도 전용 색상 토큰도 메인 지도 문서로 이동했다. AGENTS·README의 문서 안내와 상대 링크를 갱신했다.
- 검증: 새 문서의 로컬 링크, 하네스 8단계 표 보존, 공통 문서의 화면별 명세 제거, `git diff --check`를 확인했다. 문서 정리로 UI·코드 변경이 없어 앱 실행·캡처 검증은 해당하지 않는다.
- 남은 일: 앞서 요청된 커밋은 `.git` 쓰기 권한 제한으로 미완료 상태다. 하네스 구현은 이번 작업 범위에 포함하지 않는다.

## 2026-11-13 — 문서 정리 및 프로젝트 설정 커밋

- 반영: 공통·화면별 디자인 문서 분리와 [디자인 하네스 명세](../docs/design-harness.md), AGENTS·README 안내, [.codex/config.toml](../.codex/config.toml)의 프로젝트 Git 쓰기 권한 설정을 함께 커밋한다. 앞선 커밋 실패 기록의 후속 작업이다.
- 검증: 로컬 문서 링크 56개와 `git diff --check` 통과. 설정 내용은 직접 검토했으나 시스템 Python에 `tomllib`이 없어 TOML 파서 검증은 수행하지 못했다. 앱 코드·UI 변경이 없어 실행·캡처 검증은 수행하지 않았다.
- 남은 일: 하네스 플러그인 구현과 기존 기기 검증 항목은 별도 후속 작업이다.

## 2026-11-13 — design-harness CLI 뼈대

- 완료: [독립 Node 20 패키지](../tools/design-harness/package.json), [검사·승인 코어](../tools/design-harness/harness.mjs), [CLI](../tools/design-harness/bin/design-harness), [통합 테스트](../tools/design-harness/test/cli.test.mjs)를 작성했다. `check`는 현재 단계·누락·오류·승인 유효성을 읽기 전용으로 판정한다. `approve <단계> --by <이름>`은 `work/<프로젝트>/control/approvals.json`에 SHA-256·승인자·UTC 시각·선행 승인 ID를 추가하며, 파일 추가·수정·삭제와 선행 재승인 시 승인이 무효화된다. 외부 의존성은 추가하지 않았다.
- 문서: [사용법·JSON 계약·복구 절차](../tools/design-harness/README.md), [하네스 설계](../docs/design-harness.md), [기술 결정](../docs/TDD.md), [구현 계획](../docs/superpowers/plans/2026-11-13-design-harness-cli.md)을 갱신했다. 앱의 Node 22.13+ 요구사항과 CLI의 Node 20+ 요구사항을 분리했다.
- 검증: 초기 미구현 테스트 실패 확인 후 구현. Node 22.17.0 `npm test` 및 Node 20.20.2 직접 실행에서 각각 15개 통과. 승인 변경·상하위 의존성·손상 기록 보존·경로 탈출·심볼릭 링크·쓰기 잠금을 검사했다. 독립 검토도 중요 문제 없이 15개 테스트 통과. 앱 타입 검사, 로컬 문서 링크 11개, `git diff --check` 통과. 실제 저장소 check는 아직 `work/bugmap`이 없어 PRD 누락 및 종료 코드 1을 반환함을 확인했다. UI 변경이 없어 캡처는 수행하지 않았다.
- 남은 일: 의미·디자인 품질·실제 Figma 검증, 조건부 승인 정책, `stages.json` 영속화·원본 입력 추적·산출물 버전 사본 보관·승인자 인증은 후속 구현이다. 현재 `passed`는 구조 검사 범위의 통과다.

## 2026-11-13 — 단계별 생성·검사 및 Playwright 캡처 비교

- 완료: [CLI 0.2.0 사용법](../tools/design-harness/README.md)에 맞춰 `refs:capture`(레퍼런스 PNG·출처/viewport/해시), `wireframe`(JSON→편집 가능한 SVG·실제 PNG), `design-md`(tokens/components/copy→DESIGN.md), `lint:web`(실제 계산된 색·글자 크기·44px 버튼·금지 문구), `review`(사람 점수/메모·입력 해시), `handoff`(승인 버전·구현 메모·미해결 항목→HANDOFF.md/manifest)를 구현했다. check/approve가 필수 산출물·현재 입력/출력 해시·lint 위반·최신 리뷰를 검사한다. 기존 파일 재생성은 --force가 필요하고, 루트 DESIGN.md·제품 UI는 변경하지 않았다.
- 기술: Node 20·외부 npm 런타임 의존성 없음. 캡처/웹 검사는 설치된 Chromium의 별도 임시 프로필과 CDP pipe를 사용한다. [기술 결정](../docs/TDD.md)·[설계](../docs/design-harness.md)·[구현 계획](../docs/superpowers/plans/2026-11-13-design-harness-stages.md)을 갱신했다. 리뷰 최소 점수는 구현 기본 4/5이며 프로젝트 설정으로 조정한다.
- 검증: Node 20.20.2의 전체 npm test 26개 통과(브라우저 테스트 skip 0). 실제 localhost/Chrome으로 캡처·CSS 상속·반응형·가상 요소·분할된 금지 문구·승인된 전달 흐름을 확인했다. Node 22의 단계/승인 테스트 및 앱 타입 검사, 로컬 문서 링크 12개, diff 검사를 통과했다. 독립 검토의 captures 화면 ID 오판과 visibility:visible 자식 검사 누락을 수정했다. visibility 문제는 실제 브라우저의 실패→성공을 확인했고, captures 회귀 테스트는 기존 잘못된 휴리스틱을 일시 복구하면 실패하고 수정 코드에서는 통과함을 별도 확인했다.
- Playwright: 사용자 요청에 따라 [별도 QA 비교 스크립트](../tools/design-harness/qa/README.md)를 추가했다. Playwright 1.65.0은 저장소 의존성을 바꾸지 않고 임시 설치했다. 390×844 [실제 캡처](/private/tmp/design-harness-qa/playwright-web/actual.png)·[diff](/private/tmp/design-harness-qa/playwright-web/diff.png)에서 하네스 캡처와 234픽셀(0.07109%) 차이를 확인했으며 일부 글리프 주변에 차이가 보인다. 같은 Playwright 설정의 재캡처는 [차이 0개](/private/tmp/design-harness-qa/playwright-repeat/comparison.json)였다. 와이어프레임 PNG도 열어 한글·배치·잘림을 확인했다. 이들은 테스트용 임시 산출물이며 곤충맵 실제 디자인 검증이 아니다.
- 남은 일: 클릭 후 상태·키보드 흐름·닫힌 shadow DOM·이미지 픽셀·네이티브·실제 Figma 및 요구사항/화면 커버리지 검증, stages.json 영속화·버전 사본·인증된 검토자·조건부 승인 정책은 별도 구현이다.

## 2026-11-13 — 단계별 에이전트·스킬과 사람 직접 승인 흐름

- 완료: [design-flow](../.agents/skills/design-flow/SKILL.md)와 리서치·구조/와이어프레임·시스템·Figma·새 맥락 비평가의 역할 스킬 5개, [.codex/agents](../.codex/agents/)의 역할 TOML 5개를 추가했다. 리서치는 실제 캡처의 관찰·가져올 점·피할 점·해석/미검증을 구분하고, 비평은 매번 새 인스턴스/새 맥락에서 원본·캡처를 확인한다. 전체 담당·경로·재개는 [안내](../docs/design-agents.md)에 정리했다.
- 승인: 모든 AI 역할이 approve/review 실행과 사람 승인/점수 JSON 대행을 하지 않도록 명시했다. 채팅의 승인 요청에도 사람이 직접 명령을 실행해야 하며 1·4·5·7·8의 유효 승인이 없으면 후속 역할을 시작하지 않고 멈춘다. AI 비평은 critique.md, 재개 메모는 control/flow.md에 둔다. 실제 CLI·전역 설정·모델·권한은 바꾸지 않았다.
- 검증: 스킬 없는 기준 행동에서 채팅 승인을 CLI에 대신 기록하려는 행동을 확인했다. 스킬 적용 후 6개 대표 사례에서 대행 금지·승인 대기·이미지 직접 열람·상태 설계·시스템 충돌 반환·Figma 미연결 차단·새 맥락 비평을 확인했다. [평가 기록](../docs/design-agent-evals.md)에 기준/적용 결과와 한계를 남겼다. Codex CLI 0.167.0에서 역할 5개·스킬 6개 실제 카탈로그 발견을 확인했고, YAML 파싱·UI 메타데이터·로컬 참조 및 독립 검토를 통과했다. Python quick_validate는 PyYAML 부재로 실행되지 않아 기존 js-yaml 파싱·실제 Codex 로드로 대체했다. 제품 UI 변경이 없어 새 제품 캡처나 브라우저 회귀 테스트는 수행하지 않았다.
- 남은 일: 실제 프로젝트에 $design-flow를 적용해 사람의 직접 승인과 함께 순차 실행하기. 이번 작업은 에이전트/스킬 추가이며 제품 디자인 실행·실제 Figma 작업·사람 승인/점수 기록은 수행하지 않았다. 읽기 전용/사람 전용 규칙은 행동 지침이고 별도 OS 권한·신원 인증/전자서명을 구현한 것은 아니다.

## 2026-11-13 — Figma 안전 훅·노드 lint·설치 플러그인

- 완료: [Figma 계약/설치 안내](../tools/design-harness/FIGMA.md), [노드 검사](../tools/design-harness/figma.mjs), [세 훅](../tools/design-harness/hooks/hooks.json)을 구현했다. PreToolUse는 현재 시스템 승인·대상 fileKey 일치를 검사하고 불확실하면 차단한다. PostToolUse는 원격 노드 재내보내기·캡처 검수·재검사를 안내한다. Stop은 읽기 전용 check를 실행하며 사람 대기에서 무한 재개하지 않는다. control/figma.json은 공통 승인 해시에 포함한다.
- 완료: lint:figma는 화면/상태 매핑·노드 계약·색/글자 크기·금지 문구·44px 조작 영역·자동 레이아웃·기록된 컴포넌트를 검사한다. check가 현재 입력으로 재계산하므로 보고서 누락/변경/위반은 후속 승인·handoff를 막는다. [플러그인](../tools/design-harness/plugin.json)과 [마켓플레이스](../.agents/plugins/marketplace.json)에 CLI·스킬·역할 지침을 묶었다. 설치 두 명령은 FIGMA.md에 있다.
- 검증: 실패 테스트 확인 후 구현. Node 22 전체 35/35 통과(실제 Chromium 포함, skip 0). Node 20 승인/단계 회귀 33/33 및 최신 Figma/설치 테스트 9/9 통과(중복 포함). 임시 Codex 설정에서 marketplace add → plugin add 및 설치본 CLI/세 훅 명령을 확인했다. 타입 검사·번들 일치·문서 로컬 링크·diff 검사 통과. 독립 검토 Important/Critical 없음. 숫자 파일 키/시각 거부도 실패→수정→통과 확인했다. UI 변경이 없어 새 제품 캡처 검수는 해당하지 않는다.
- 남은 일/한계: 사용하는 환경에 플러그인 설치·활성화 후 사용자가 훅을 직접 검토/신뢰해야 작동한다. 실제 원격 Figma 작업·노드 재내보내기·시각 검수·사용자 환경 신뢰 승인은 이번에 수행하지 않았다. 로컬 JSON은 원격 진위/최신성·실제 변수 바인딩·동작을 인증하지 않는다. 사람 승인/리뷰 대행·전역 설정 변경·원격 push는 하지 않았다.

## 2026-11-13 — 로그인 화면 하네스 첫 실행 · PRD 승인 대기

- 진행: 사용자 요청의 현재 Figma 페이지 로그인 재디자인을 [bugmap-login 실행](../work/bugmap-login/README.md)으로 시작했다. 참조 대화를 read_thread로 읽고 실제 연결 BugMap/Page 1(0:1) 및 기존 로그인 1:2·2:2를 조회했다. [현재 원격 캡처](../work/bugmap-login/01-prd/baseline/) 두 개를 새로 저장하고 직접 열었다. 기존 Figma 노드/앱 코드는 변경하지 않았다.
- 준비: [로그인 PRD](../work/bugmap-login/01-prd/PRD.md), 요구사항 CSV, 원본 문서 SHA-256·대상 파일/보존 범위·제안/충돌 기록·[재개 메모](../work/bugmap-login/control/flow.md)를 작성했다. 새 맥락 design_critic의 [비평 원문](../work/bugmap-login/01-prd/critique.md)을 보존했다. 판정 ready, 약관/정책 동작 CSV 추적성 경미 지적 1건은 구조 단계 대응 필요로 남겼다.
- 검증: check는 prd=awaiting_approval/canApprove=true, 후속 단계 blocked. 원본 문서 해시 일치 및 diff 검사 통과. [직접 정책 함수 진단](../work/bugmap-login/control/harness-diagnostic.json)에서 시스템 미승인 Figma 쓰기 deny와 Stop 현재 단계 반환을 확인했다. 실제 MCP 쓰기 시도나 자동 runtime 훅 차단 검증은 하지 않았다. 플러그인 목록 installed=[]로 현재 자동 훅 적용은 확인되지 않았다. 브리지의 읽기 도구 일부도 쓰기로 분류되는 보완점을 기록했다.
- 남은 일: 사람이 로그인 범위·제공자·브랜드 공식 자산 예외를 검토하고 approve prd --project bugmap-login --by 본인명 실행. 유효 승인 후 research부터 순차 진행하고 4·5·7·8 사람 승인도 지킨다. 새 로그인 디자인/Figma 편집·최신 브랜드 리서치·노드 lint·최종 전달은 미완료다. 사람 승인/리뷰 대행, 훅 자동 신뢰, 전역 설치, 커밋은 수행하지 않았다.

## 2026-11-13 — 로그인 리서치·구조·와이어프레임 · 4단계 승인 대기

- 확인: 사용자 직접 PRD 승인(jungmin, ID 20dc1b08-a6d8-487f-87cb-9c6c9464ce9b)이 현재 입력 해시와 일치해 passed임을 확인하고 순차 재개했다. 사람 승인/리뷰를 에이전트가 생성·수정하지 않았다.
- 완료: [공식 자료 리서치](../work/bugmap-login/02-research/sources.md), 실제 PNG 3개·실패 보존 1개, 관찰·추천·한계를 작성했다. 새 맥락 비평 ready 및 기계 검사 통과. 승인 PRD의 일반 UI Lucide/브랜드 공식 자산 예외를 [공통 기준](../docs/DESIGN.md)·[로그인 기준](../docs/screens/login.md)에 반영했다. 착수 해시는 보존하고 변경 후 해시·승인 근거를 control/flow.md에 기록했다.
- 준비: [두 크기·10상태 전체 비교](../work/bugmap-login/04-wireframes/index.html), [행동·요구사항 추적](../work/bugmap-login/03-structure/behavior.md), SVG 20개·실제 PNG 20개·검수/해시를 작성했다. 상태 문구에서 기술 주석을 분리했다. 새 맥락 비평가가 20 PNG를 모두 직접 확인했다. 정책 검토판 전이 CSV 두 셀의 경미 불일치를 수정한 뒤 다른 새 맥락 비평에서 ready를 확인했다. [최초 비평](../work/bugmap-login/04-wireframes/critique.md)·[변경 범위 비평](../work/bugmap-login/04-wireframes/critique-transition.md) 원문을 보존했다. 상태표의 지원정보 분기 요약 명료화는 비차단 경미 제안으로 남으며 상세 flows/behavior가 구현 기준이다.
- 검증: prd/research/structure passed, wireframes awaiting_approval/canApprove=true. PNG·SVG 40개 증거 해시 일치, CSV·JSON 20상태쌍 대조, 버튼 48px·조작 영역 44px 이상·두 화면 경계, 비교 페이지 로컬 링크 63개 및 diff 검사 통과. 조정자도 대표 기본/컴팩트·로딩·오류·미지원·정책 캡처를 직접 열었다. 제품 코드 변경이 없어 앱 테스트는 반복하지 않았다.
- 남은 일: 사람이 wireframes 승인을 직접 실행한 뒤 시스템 단계로 진행한다. 공식 브랜드 원본 자산·한국어 Apple·최종 색/폰트·실제 Figma 새 프레임은 아직 미작성이다. 인증 SDK·동적 스크롤·실기기 접근성·정책 링크·최종 검증은 미완료다. 자동 훅 설치/신뢰, 원격 Figma 쓰기·기존 노드 변경·커밋은 수행하지 않았다. [재개 메모](../work/bugmap-login/control/flow.md)에 사람 명령과 미검증 항목을 남겼다.

## 2026-11-13 — 로그인 디자인 시스템 · 5단계 승인 대기

- 확인: jungmin의 와이어프레임 승인(ID df0fd77a-a4a2-4800-b7e3-a9392d037a8b)이 현재 산출물과 일치한다. 1~4단계 passed를 확인한 뒤 05-design-system만 진행했다.
- 준비: [시스템·상태 검토 페이지](../work/bugmap-login/05-design-system/index.html), [대표 화면](../work/bugmap-login/05-design-system/captures/390x844-default.png), [컴포넌트 보드](../work/bugmap-login/05-design-system/captures/components-board.png), tokens/components/copy JSON·생성 DESIGN.md·실제 PNG 23개를 작성했다. 카카오·네이버는 사용자 제공 원본, Apple은 공식 한국어 버튼 API 원본을 사용했다. 네이버는 검정 문구의 공식 흰색형을 선택하고 녹색형의 3.09:1 대비 한계를 분리했다. [출처·배율](../work/bugmap-login/05-design-system/asset-sources.md)과 [자체 검수](../work/bugmap-login/05-design-system/self-check.md)에 실제 대체 폰트·한계를 기록했다.
- 검토: 전체 새 맥락 비평 ready에서 발견한 복구 버튼의 2px 너비 차이를 최소 CSS 수정으로 해결했다. 390px에서 173/173×48px, 360px에서 158/158×48px를 재렌더로 확인했다. 사용량 제한으로 중단된 변경 범위 비평을 새 맥락에서 재개해 ready/수정 필요 없음으로 완료했다. [전체 비평](../work/bugmap-login/05-design-system/critique.md)·[변경 범위 비평](../work/bugmap-login/05-design-system/critique-recovery.md) 원문을 보존했다.
- 검증: 20상태 렌더 검사 이슈 0, 로컬 HTML의 실제 클릭 전이 3개 통과. 입력/산출물 해시 149개 일치와 사용자 원본 78개 변경 없음을 조정자도 확인했다. 수정된 오류 화면 두 크기를 직접 열었다. 기계 check는 design-system awaiting_approval/canApprove=true, 이후 단계 blocked다. 제품 코드 변경이 없어 앱 테스트는 반복하지 않았다.
- 남은 일: 사람이 시스템 시각 방향을 승인해야 Figma 단계로 진행한다. 자동 훅 설치/신뢰·브리지 읽기 도구 분류·공식 PNG의 IMAGE-fill lint 지원은 후속 과제이며 아직 해결됐다고 주장하지 않는다. 실제 Figma 편집·최종 검증·인증 SDK·실기기 접근성·정책 연결은 미완료다. 사람 승인/리뷰 대행·사용자 자산 변경·기존 Figma 노드 변경·커밋은 수행하지 않았다. 재개 명령과 사람 승인 명령은 [flow.md](../work/bugmap-login/control/flow.md)에 있다.

# 2026-11-13 — 정식 Figma 대상 확인·준비 코드 보완

- 사용자 URL의 정식 파일 키 `LynbxdW8Qf7TavCrPLd2nY`를 공식 Figma get_metadata로 확인. 기존5루트 ID/위치/크기 일치. 응답: `work/bugmap-login/06-figma/official-metadata.xml`.
- CLI/플러그인0.3.1: manifest 기반 공식 PNG 이미지 매핑 검사, 회전/불투명도/비율 검사, 브리지 조회 도구 분류, Finder 일반 `.DS_Store` 해시 제외. 사람 로그는 변경하지 않음.
- 검증: npm test39/39(skip0, 실제 Chromium 포함), bundle-skills --check, git diff --check 통과. 독립 코드 검토와 수정: `work/bugmap-login/06-figma/prerequisite-review.md`.
- 정식 대상 등록은 실제 공통 입력 변경이므로1·4·5 사람 재승인 대기. 기존 승인 대비 차이는 `control/figma.json`만 확인(`06-figma/target-check.json`). 이전 설정/변경 이유/재개 명령은 control/history/·figma-target-update.md·flow.md. 05 시스템 원본과 기존 승인 로그 유지.
- 남은 일: 사람 재승인 확인 뒤 새 Figma 프레임·실제 원격 노드/캡처·대응HTML·lint·독립 비평·사람 검증7. 원격 쓰기0건. 자동 훅 설치/신뢰도 아직 미확인. 전체 디자인 작업 완료 아님.

## 2026-11-13 — 로그인 Figma 생성, 검증은 호출 한도로 중단

- 사용자 재승인 후 실제 check에서1~5 passed를 확인했다. 정식 BugMap Page1에 새 로그인20프레임(두크기×10상태), 토큰76·텍스트스타일7·컴포넌트/세트를 공식 Figma 도구로 생성했다. 기본390: https://www.figma.com/design/LynbxdW8Qf7TavCrPLd2nY/BugMap?node-id=72-26 / 기본360: node-id=72-631. 기존5루트는쓰기범위에서제외했다.
- 증거: work/bugmap-login/06-figma/README.md·change-log.md·screen-ledger.json·node-map.json. 공식PNG2개와기존bridge원격PNG20개를저장. 담당자와새맥락비평가는20상태모두직접열었다. 조정자는기본/오류/로딩/미지원/정책대표를직접열었다. 상세raw는8/20만재조회(nodes.partial.json).
- 차단: 공식서버Starter MCP호출한도(quota-blocker.json). 미완료raw를nodes.json으로위장하지않았다. 복구버튼390의172/174→173/173(360목표158/158)·로딩아이콘회색보정도남음. 준비한pending-repair.js는미실행. 전체Figma lint/웹lint·실제인증·프로토타입·기기접근성·사람검증7미완료. 추가승인은현재필요없다.
- 비평: critique-partial.md원문blocked,시각잘림/브랜드왜곡중요발견없음. 매핑20행/capture/HTML경로존재와rawExported8/12를조정자확인해critique-response.md에별도기록. 수정/전체내보내기뒤새맥락재검토필요.
- 코드검증: 실제가드의work일반파일ENOTDIR와native인스턴스자손ID지원문제를실패테스트후수정. 전체npm test41/41(skip0),bundle검사,diff검사통과. 독립코드리뷰Important/Critical없음(prerequisite-review.md). 자동가드플러그인설치/신뢰는미확인,쓰기는매번로컬정책검사후수행했다. 과금변경·사람기록대행·기존bridge쓰기없음.
- 재개: control/flow.md와change-log.md순서대로한도/대상/승인확인→실제보정→20루트원격raw·이미지매핑·캡처갱신→lint/새비평→사람검증7. 단계6과전체프로젝트를완료로기록하지않는다.

## 2026-11-13 — Talk To Figma 연결 후 부분 보정·전체 검증 차단

- 사용자 채널 t0852evy로 설치된 로컬 MCP SDK/stdio 서버를 연결했다. Talk 도구가 현재 세션에 직접 노출되지 않아 절대 bun/server 경로를 사용했고 localhost3055는 샌드박스 밖 실행으로 성공했다. 플러그인/전역 설정은 변경하지 않았다.
- 실제 Page0:1의 보존5루트·신규28루트 대조 및 로컬가드검사 뒤 오류4화면의 복구8INSTANCE를 보정했다.390은173/173px,360은158/158px,높이48px을 실제 전후 조회로 확인했다. 최신PNG20개를 재캡처하고 담당자는 전부, 조정자는 오류2크기·로딩 대표를 직접 열었다.20PNG SHA와20매핑 확인 및 diff검사 통과.
- 산출물: [실행·검수보고](../work/bugmap-login/06-figma/talk-repair-report.md), talk-repair-log.json·전후응답·captures/talk/·갱신 README/node-map/capture-manifest/change-log. 실행스크립트06/scripts/talk-repair.mjs.
- 남은 일: Talk가 VECTOR·boundVariables·imageRef·layoutMode를 생략하고 실제 execute_code를 제공하지 않아 전체raw nodes.json 미완료. LoaderCircle secondary바인딩도 보존 가능한 도구가 필요하다. 최신check는1~5passed,6in_progress(nodes.json누락),7~8blocked다. 기존partial raw는 과거증거로 보존하고 수정4루트 rawExported=false로 구분했다. 전체lint·7단계·사람승인대행은 진행하지 않았다. 연결 보완 후 재개사항은 [flow](../work/bugmap-login/control/flow.md)에 기록했다.
- 독립 비평: [원문](../work/bugmap-login/06-figma/critique-talk-repair.md), 오류4·기본2·로딩1 직접 이미지 확인,20PNG해시일치. 수리범위ready/전체6blocked. fileKey직접확인·비필터raw부족은미검증으로유지.
- 최종 메타데이터 별도 새맥락 [비평](../work/bugmap-login/06-figma/critique-talk-metadata.md)은 지정문서범위ready.20매핑·20PNG해시·과거raw구분일치. 전체6blocked유지.

## 2026-11-13 — 디자인 하네스가 놓친 시각 결함 검사 보완

- 완료: `lint:web`에 레이아웃 규칙(`text-clipped`·`overlap`·`offscreen`·`contrast`)과 승인된 `05-design-system/captures/`와의 픽셀 비교(`visual-diff`, 기준 누락 시 `visual-baseline-missing`)를 추가했다. 승인·리뷰 해시 비교에서 줄바꿈(CRLF/LF)만 다른 텍스트를 같은 내용으로 보게 했다.
- 산출물: [lint 규칙](../tools/design-harness/web-rules.mjs), [lint 실행](../tools/design-harness/browser-commands.mjs), [해시 비교](../tools/design-harness/io.mjs), [CLI 안내](../tools/design-harness/README.md), [하네스 명세](../docs/design-harness.md), 회귀 테스트 2개.
- 검증: `npm test` 43/43 통과. 새 테스트 2개는 수정 전 코드에서 실패함을 확인했다. 임시 복사본의 bugmap-login 42개 실행(20 HTML+screen.html × 2 viewport)에서 새 규칙 오탐 0건, 승인 캡처 차이 0%. 같은 복사본에 결함 9종을 넣었을 때 수정 전 3종 → 수정 후 9종 검출. 새로 받은 저장소에서 `check` 1~5단계 passed(수정 전 4단계 needs_revision).
- 남은 일: 실제 앱 `src/` 화면은 여전히 하네스 검사 대상이 아니다. 다른 OS·글꼴 환경의 허용치, 클릭 후 상태·키보드 흐름, 실제 Figma 노드 시각 비교는 별도다. bugmap-login의 07-validation은 6단계 완료 후 생성해야 한다.

## 2026-11-16 — Figma 기본 도구 선택 지침 확인

- 완료: design-figma 스킬·담당 역할·배포 스킬·Figma 훅을 조회해 TalkToFigmaMCP Plugin을 기본으로 지정하는 규칙이 없음을 확인했다. 현재 지침은 실제 연결된 Figma 도구를 확인하고 대응 스킬을 적용하도록 한다.
- 근거: `.agents/skills/design-figma/SKILL.md`, `.codex/agents/design_figma_builder.toml`, `tools/design-harness/hooks/policy.mjs`. diff로 배포 스킬에는 설치 경로·Figma 계약 안내만 추가됨을 확인했다. 과거 Talk 사용 기록은 기본 도구 설정과 구분했다.
- 검증 범위: 저장소 지침과 현재 노출 도구 목록을 확인했다. Talk의 현재 서버·채널 연결은 검증하지 않았다. 도구 선택 정책 변경은 수행하지 않았다.

## 2026-11-16 — Kyro 참고 로그인 단일 화면 PRD 준비

- 완료: work/bugmap-login-kyro/에 기본 화면1개용 PRD·요구사항·결정·Figma 대상·재개 메모 작성. 기존 bugmap-login 산출물 및 Figma 노드는 보존.
- 실제 확인: example/kyroFirstPage.png 직접 열람. CLI로 Cursor Talk To Figma MCP 채널 b6q2ot0a 연결, Page 1(0:1)과 BugMap-logo-vector(126:706, 1000x310) 조회 및 PNG 직접 확인. 증거는 control/cursor-document.json·cursor-logo.json·logo.png·cursor-preflight.mjs.
- 검증: 새 맥락 design_critic PRD ready, 경미 출처 구분 지적 수정. 01-prd/critique.md에 원문 보존. 최종 check는 PRD awaiting_approval/canApprove true, 후속 blocked.
- 남은 일: 사람 PRD 승인 후 리서치부터 진행. 실제 로그인 디자인 생성은 미수행. 실제 fileKey 및 벡터 상세/내보내기 한계는 후속 확인. 사람 승인·리뷰 대행 없음.

## 2026-11-16 — Kyro 로그인 리서치·구조·와이어프레임 준비

- 완료: PRD 직접 승인 유효 확인 후 work/bugmap-login-kyro/02-research/와03-structure/ 및04-wireframes/ 작성. 기본 login/default390x844 한장만 생성.
- 산출물: 02-research/sources.md·findings.md·recommendations.md·reuse-verification.json 및 공식PNG3개, 03-structure/screens.csv·states.csv·flows.mmd, 04-wireframes/wireframes.json·login/default.svg·captures/login/default.png·review.md·critique.md.
- 검증: 공식 과거캡처 날짜·해시·치수 일치 및 이미지 직접 확인. wireframe CLI 기본 Chromium 실패 뒤 동일명령 escalation승인 실행 exit0. 조정자 실제PNG확인, 기본1개/버튼358x60/간격8px/로고슬롯100:31 확인. 리서치·구조와이어프레임 새맥락 독립비평 모두 ready. 최종check PRD/research/structure passed, wireframes awaiting_approval/canApprove true.
- 한계: 새 원격 리서치캡처 실패/재요청 중단으로2026-11-12 공식캡처를 정직하게 재사용. 현재공식지침·최종색/대비·공식버튼/로고벡터·Figma동일성·실제인증은 미검증.
- 남은 일: 사람이 wireframes 승인 명령 실행 후 디자인 시스템부터 재개. Figma제작은 미시작. 사람승인/리뷰 대행 없음. 재개명령은 control/flow.md.

## 2026-11-16 — Kyro 로그인 디자인 시스템 시안 준비

- 완료: 와이어프레임 승인10b63571-f547-466f-aa49-aa7cf37fbf09 유효확인 후 work/bugmap-login-kyro/05-design-system/에 기본390x844시안1개·토큰·컴포넌트·문구·생성DESIGN.md·아이콘/자산출처·manifest·재현스크립트 작성.
- 산출물: 05-design-system/captures/390x844-default.png, preview.svg, screen.html/styles.css, render-report.json, review.md, critique.md.
- 검증: render localhost EPERM 후 동일명령 escalation승인 실제Chromium캡처. 담당자·조정자·새맥락비평가가 PNG직접확인. 버튼358x60/간격8/overflow없음/이미지비율보존. 제목대비17.74:1, 본문약관7.56:1. 본문토큰14/28정합화 및 로고주요색#107B34측정. 실제폰트Apple SD Gothic Neo/SF. 독립비평ready/필수수정없음. 최종check 1~4passed, design-system awaiting_approval/canApprove true.
- 남은 일: 사람이 design-system 승인 후 Cursor MCP CLI채널b6q2ot0a로 Figma제작. 지정원본벡터126:706복제는 후속이며 로컬PNG로고는 미리보기전용. 실제Figma동일성/바인딩/원격캡처/인증 및 최신브랜드규정은 미검증. 사람approve/review대행과Figma쓰기없음. 재개는 control/flow.md.

## 2026-11-16 — Cursor MCP 로그인 Figma 부분 제작·도구 제한

- 실제 제작: Cursor MCP CLI채널b6q2ot0a만으로 기존Page1에 새루트156:1282(390x844)1개 추가. 지정원본벡터로고126:706을복제156:1285로스케일,소개·공식3버튼·약관배치. 실제캡처06-figma/captures/figma-default.png 직접확인. 링크https://www.figma.com/design/LynbxdW8Qf7TavCrPLd2nY/BugMap?node-id=156-1282 .
- 산출물: work/bugmap-login-kyro/06-figma/node-map.json·change-log.md·build-log.json·root-summary.json·capture-manifest.json·raw-export-status.json·critique.md·web/ 및실행스크립트. 다중실행선택용루트.design-harness.json설정.
- 검증: 기존36루트ID/이름/타입목록보존,원본로고전후조회동일해시. 캡처SHAf07a0b2f896dbdcc9dd67c3add3f154ab09bcc3001ae5b75256a396edebc2f9a. 새맥락비평needs_revision:지도누락중요/조판차이경미/raw전체조회불가차단. 최종check1~5passed/6in_progress(nodes.json누락).
- 미완료: 현Cursor플러그인에SVG/벡터경로·회전·폰트/조판설정·전체raw조회지원이없어승인지도와글꼴미구현,하단모서리차이남음. nodes.json추정작성/전체lint완료/사람승인대행/7단계이후진행없음.
- 사용자최신제약:공식Figma도구사용금지. 실제공식쓰기/읽기호출없음. 플러그인수정/설치도수행하지않음. 지원기능확보후기존루트만수리해야하며전체완료로기록하지않는다. 재개조건control/flow.md.

## 2026-11-16 — 로그인 디자인 산출물 커밋 대상 검증

- 커밋 범위: .design-harness.json, example/kyroFirstPage.png, work/bugmap-login-kyro/ 전체 산출물과 이 진행 기록. 사람의 기존 승인 기록은 변경 없이 포함한다.
- 검증: JSON33개 파싱 및 JavaScript스크립트6개 node --check 통과, git diff --check 통과. 새 하네스검사1~5passed/6in_progress(nodes.json누락),7~8blocked 확인.
- 남은 일: 지도·글꼴·전체원격구조검증 등6단계미완료사항 유지. 이번 커밋은 부분결과 보존이며 디자인완료나후속단계승인이 아니다.

## 2026-11-16 — 지도 중심 화면 색상 기준 정리

- Figma의 첫 로그인(134:1239), 메인 발견 지도(163:1319), 발견/채집 기록 작성(164:1431)에 사용한 공통 색을 `src/theme/tokens.ts`의 `mapFlowColors`와 `docs/DESIGN.md`에 추가했다. 화면별 Figma 링크와 색상 역할은 공통 디자인 문서에서 확인할 수 있다.
- 검증: 제작 시 사용한 색상 값과 기존 렌더링을 기준으로 정리했고 토큰 26개의 문서 일치, `npm run typecheck`, `git diff --check`를 확인했다. Figma 재조회는 시간 초과됐다. 앱 화면에 다크 토큰을 연결하는 작업은 후속 범위다.

## 2026-11-16 — Cursor MCP 로그인 전체 노드 내보내기

- Cursor MCP 서버와 로컬 Figma 플러그인에 읽기 전용 `get_node_tree`를 추가했다. 기존 로그인 프레임 156:1282의 노드 36개(벡터 16개)를 스캔 결과와 대조했고, 이미지 해시 2개를 확인했다. 파일 키는 기존 노드 매핑의 Figma URL과 대조했다.
- 산출물은 [nodes.json](../work/bugmap-login-kyro/06-figma/nodes.json)과 [Figma 검사 보고서](../work/bugmap-login-kyro/07-validation/figma-lint.json)다. 검사는 오토레이아웃 미적용 11건과 기본 항등 변환을 이미지 변경으로 보고한 2건을 기록했다. `check`는 1~5단계 통과, Figma 단계 진행 중이다.
- 기존 Figma 프레임은 조회만 했다. 오토레이아웃과 이미지 검사 규칙 확인은 후속 작업이다.

## 2026-11-19 — 메인 발견 지도 제품·디자인 기준 갱신

- [PRD](../docs/PRD.md)와 [DESIGN](../docs/DESIGN.md)에 Mapbox 로고·출처, 내 주변 반경, 확대 수준별 기록 표시, 개별 기록 상세 카드의 요구사항과 검수 기준을 추가했다. [TDD](../docs/TDD.md)에 지도 레이어 기반 구현을 남기고 [화면 명세](../docs/screens/main-map.md)에 07 시안의 적용 기준을 연결했다.
- 문서 내 요구사항과 공식 Mapbox 출처 지침을 대조했다. 네이티브 지도 연동과 Figma 시안 반영은 후속 작업이다.

## 2026-11-19 — BugMapHaness 05 로그인 하네스 준비

- [실행 PRD](../work/bugmap-login-map-harness/01-prd/PRD.md), 수용 기준 6개와 [재개 메모](../work/bugmap-login-map-harness/control/flow.md)를 준비했다. BugMap의 05 원본 390×844 PNG와 노드 조회를 보관했고, 대상 채널에 연결해 Page 1과 기존 지도 7:2를 확인했다.
- 원본 캡처를 열고 해시·치수 및 수용 기준을 대조했다. 독립 비평의 자산·레이어·버튼 검수 제안을 반영했다. 사용자가 공유한 링크의 파일 키와 페이지를 대상 설정에 고정했다. 하네스가 요구하는 PRD 사람 승인과 대상 전체 노드 검증 경로 확인이 남았다. Figma 제작은 시작하지 않았다.

## 2026-11-19 — BugMapHaness 05 로그인 리서치·구조·와이어프레임

- PRD 승인 `bc172c53-cf59-4d91-9d5e-66658726b19b`을 확인했다. [리서치](../work/bugmap-login-map-harness/02-research/findings.md)는 원본 PNG와 2026-11-12 제공자 공식 캡처 3장을 직접 대조하고, 2026-11-19 공식 본문과 승인 시안의 차이를 기록했다.
- [화면 구조](../work/bugmap-login-map-harness/03-structure/screens.csv)와 [기본형 390×844 와이어프레임](../work/bugmap-login-map-harness/04-wireframes/captures/login/default.png)을 작성했다. 로컬 Chromium 실행 권한으로 SVG·PNG를 생성했다. 경계선과 겹친 ‘한강’을 수정하고 재캡처했다. 버튼 크기 358×48px, 간격 12px, 한 화면·수용 조건 6개 연결 및 해시를 검증했다. 리서치와 구조·와이어프레임 독립 비평은 준비 완료로 판정했다.
- 다음 단계는 사용자 와이어프레임 승인 뒤 디자인 시스템이다. 원본과 대상의 Figma 편집 및 실제 제공자 로그인 연동은 진행하지 않았다. 재개 명령은 [진행 메모](../work/bugmap-login-map-harness/control/flow.md)에 있다.

## 2026-11-19 — BugMapHaness 05 로그인 디자인 시스템 시안

- 와이어프레임 승인 `c375b92c-4613-406e-89d7-9dbc42903756`을 확인했다. [디자인 명세](../work/bugmap-login-map-harness/05-design-system/DESIGN.md), [390×844 기본 시안](../work/bugmap-login-map-harness/05-design-system/captures/390x844-default.png), [자산·대조 결과](../work/bugmap-login-map-harness/05-design-system/review.md)를 준비했다. 원본 지도·페이드 합성 PNG, 무배경 #C5EE79 SVG, 358×48px·간격 12px·모서리 설정 32px 소셜 버튼을 적용했다.
- 로컬 Chromium 캡처를 직접 확인했다. Apple 버튼 이미지의 외곽 마스킹을 수정하고 경계와 한강 라벨을 밝게 보정했다. 최종 기하 9건·대비 13건, 등록 PNG 3개 해시 검증, 독립 비평을 마쳤다.
- 디자인 시스템 사람 승인 뒤 BugMapHaness에서 편집한다. 대상 파일에 실제 프레임은 아직 추가하지 않았으며 전체 노드 내보내기와 원격 레이어·시각 비교가 남았다.

## 2026-11-19 — BugMapHaness 05 데스크톱 CLI 제작 준비

- 디자인 시스템 승인 `ae7e9258-e0ef-465b-a759-45c6bef54c98`를 확인했다. CLI로 채널 y5fz18ft의 BugMapHaness Page 1과 기존 02 노드 7:2를 조회했다. 실행 중인 플러그인의 SVG 가져오기 및 전체 트리 미지원을 확인했다.
- 기존 로컬 개발용 Cursor MCP Plugin에 대상·승인 시안 전용 제작 명령을 추가했다. [CLI 경로](../work/bugmap-login-map-harness/06-figma/cli/README.md), [읽기 확인](../work/bugmap-login-map-harness/06-figma/cli-preflight.json), [검증용 HTML](../work/bugmap-login-map-harness/06-figma/web/login.html)을 저장했다. 플러그인 원본 백업 및 구문 검사, 모의 대상 보호·실패 복구·중복 방지 검사를 수행했다.
- 대상 플러그인 재실행과 새 채널 연결을 기다린다. 이 시점에는 Figma 프레임 제작이나 원격 캡처, Figma 검사, HTML 실렌더를 수행하지 않았다. 브라우저로 화면을 그리지 않았다.

## 2026-11-19 — 전용 데스크톱 CLI 연결 준비

- 재실행 채널 `8wmnqe92`에서 BugMapHaness Page 1과 기존 지도 `7:2`를 다시 확인했다. 새 제작 확인 명령과 전체 트리 명령이 둘 다 Unknown으로 응답해 이전 플러그인 명령이 로드됐음을 확인했다.
- 로컬 전용 개발 플러그인 [매니페스트](/Users/mac/Documents/ChatGPT/BugMap/bugmap05-figma-cli/manifest.json)를 준비했다. 새 이름은 BugMap 05 CLI이며 포트 3055의 `k7v4m3p9`만 사용한다. 모의 UI 요청·응답, 코드 구문을 검증했다. Figma 원격 제작과 캡처는 전용 플러그인의 실행을 기다린다.

## 2026-11-19 — BugMapHaness 05 로그인 CLI 제작 및 검수

- 사용자가 새로 제공한 채널 `o5pf3rim`의 기존 개발용 Cursor MCP Plugin에서 제작 명령이 동작했다. Figma 데스크톱에 390×844 [로그인 19:2](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHaness?node-id=19-2) 한 장을 CLI로 제작했다. 별도 개발 플러그인은 쓰지 않았다.
- 최종 [원격 PNG](../work/bugmap-login-map-harness/06-figma/captures/login-default.png)에서 지도·페이드와 소셜 자산, 벡터 로고를 직접 검수했다. SVG 치수와 소개 오토레이아웃을 보정했다. Figma 검사 74개 노드 및 HTML 검수 이슈 0건이며 HTML과 승인 PNG 비교 변경 픽셀 0건이다.
- 대상 기존 `7:2`는 PRD·제작 직전·최종 해시가 같다. 원본 파일에 쓰지 않았고 원본 제작 후 재조회는 타임아웃으로 남았다. [원격 보존 기록](../work/bugmap-login-map-harness/06-figma/preservation.json) · [검증 결과](../work/bugmap-login-map-harness/07-validation/report.md)

## 2026-11-19 — BugMap 원본 05 보존 대조 완료

- 새 채널 `q1ph8ega`의 원본 BugMap 05를 CLI로 읽었다. 제작 전후 `get_node_info` 해시, 레이어 102개의 ID·유형, 390×844 PNG 전체 바이트가 일치했다. 해당 채널의 `get_node_tree` 미지원은 [원본 비교 근거](../work/bugmap-login-map-harness/06-figma/preservation/source-compatible-report.json)에 남겼다.
- [검증 보고서](../work/bugmap-login-map-harness/07-validation/report.md), 수용 조건 6개, 독립 비평을 갱신했다. 대상 지도 7:2 보존 근거와 Figma·HTML 자동 검사 결과를 유지했다. 최종 검수 점수와 승인은 사람이 기록해야 한다.

## 2026-11-19 — BugMapHaness 첫 로그인 핸드오프 준비

- 검증 승인 `835f3541-c6fd-429d-b509-5e72826e3a93`을 확인하고 [핸드오프](../work/bugmap-login-map-harness/08-handoff/HANDOFF.md), 개발 메모, 전달 자산 7개, 미결 항목과 매니페스트를 만들었다.
- Figma 캡처를 직접 확인했다. 요구사항 6개, 자산의 원본 바이트, 매니페스트 해시와 상대 링크를 대조했다. 독립 비평의 제안에 따라 약관 노드 및 컴포넌트 이름을 추가했다. 핸드오프 수락은 사람이 기록한다.

## 2026-11-19 — BugMapHaness 첫 로그인 디자인 하네스 완료

- 최종 핸드오프 승인 `949fe250-4b1a-40fe-a4f3-e6bed0268854`를 확인했다. 하네스의 실제 검사에서 8단계 모두 `passed`, `complete: true`였다.
- [Figma 19:2](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHaness?node-id=19-2), [핸드오프](../work/bugmap-login-map-harness/08-handoff/HANDOFF.md), [검증 보고서](../work/bugmap-login-map-harness/07-validation/report.md)를 연결했다. 제품 인증과 실기기 검증은 [미결 항목](../work/bugmap-login-map-harness/08-handoff/open-items.md)을 따른다.

## 2026-11-19 — BugMapHaness 로그인 후 메인 지도 와이어프레임 준비

- PRD 승인을 확인하고 [리서치](../work/bugmap-main-map-harness/02-research/sources.md), [화면 흐름](../work/bugmap-main-map-harness/03-structure/flows.mmd), [접힌 기본 시안 390×844](../work/bugmap-main-map-harness/04-wireframes/captures/main-map/default.png)을 준비했다. 지도 위 GPS와 기록, 패널의 곤충·지역 검색과 네 탭, 드래그 손잡이, Mapbox 출처 위치를 잡았다.
- Kyro, BugMap 02, Mapbox 문서의 실제 캡처와 생성된 와이어프레임을 직접 확인했다. 배치 검수, 최소 44×44px 터치 영역과 안전 영역, 요구사항 8개 대조 및 하네스 검사를 기록했다. [검수 기록](../work/bugmap-main-map-harness/04-wireframes/review.md)
- 다음 단계는 사람의 와이어프레임 승인이다. [재개 지점](../work/bugmap-main-map-harness/control/flow.md)에서 승인 명령을 확인할 수 있다. 이후 디자인 시스템과 Figma 제작을 진행하며 확장 화면은 후속 범위다.

## 2026-11-19 — 메인 지도 묶음 마커를 총 건수로 표시

- 사용자 피드백을 반영해 가까운 관찰·채집 기록을 `기록 N` 한 배지로 표시했다. 와이어프레임 예시는 `기록 7`, `기록 3`, `기록 5`다. 너비를 84px에서 64px로 줄이고 높이 44px를 유지했다. 개별 기록 상세에 유형을 표시하도록 [화면 명세](../docs/screens/main-map.md)와 [지도 흐름](../work/bugmap-main-map-harness/03-structure/flows.mmd)을 갱신했다.
- [수정 PNG](../work/bugmap-main-map-harness/04-wireframes/captures/main-map/default.png)를 직접 열어 세 배지의 문구와 배치를 확인했다. 하네스가 만든 SVG·PNG 해시와 좌표를 대조했다. 다음 단계는 업데이트된 와이어프레임 승인이다. 실제 지도 확대와 기록 상세 동작은 구현 검증 범위다.

## 2026-11-19 — BugMapHaness 메인 지도 다크 시안 준비

- 와이어프레임 승인 `100b8aa6-78a7-4719-abd7-ca0e844900ee`를 확인했다. [390×844 대표 시안](../work/bugmap-main-map-harness/05-design-system/captures/390x844-default.png)에 BugMap 다크 팔레트와 Pretendard, 시연용 지도, 공식 Mapbox 로고를 적용했다. ‘기록 N’ 배지와 GPS·발견/채집 기록 버튼, 검색창 및 네 탭의 배치를 검수했다.
- 대표 화면을 실제 Chromium으로 렌더링하고 직접 열었다. 13개 배치·문구 검사와 21개 대비 검사 통과, 텍스트 최저 5.01:1, 손잡이 6.46:1, 12개 터치 영역 최소 44×44px를 확인했다. [디자인 시스템](../work/bugmap-main-map-harness/05-design-system/DESIGN.md) · [검수 기록](../work/bugmap-main-map-harness/05-design-system/review.md)
- 다음 단계는 사람의 디자인 시스템 승인이다. Figma 편집 가능 레이어와 기존 노드 보존, 실제 기기의 지도·검색·드래그·GPS 동작은 후속 검증 대상이다. [재개 지점](../work/bugmap-main-map-harness/control/flow.md)

## 2026-11-19 — BugMapHarness 메인 지도 Figma 제작

- 디자인 시스템 승인 `b95f6ebe-352d-4004-9602-93da1a83250f`로 Cursor MCP에서 [메인 · 발견 지도 41:81](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=41-81)을 제작했다. 기록 묶음 컴포넌트 인스턴스 3개, 하단 패널 및 탭, 검색, GPS·기록, 지도 벡터를 구성했다. Figma에서 가용한 한국어 글꼴 Noto Sans KR을 적용했다.
- 지도·아이콘 SVG 기하를 보정해 [390×844 실제 Figma 캡처](../work/bugmap-main-map-harness/06-figma/captures/main-map-default.png)를 직접 확인했다. 기존 `7:2`·`19:2`는 원격 트리와 PNG 해시로 보존을 확인했다. 임시 제작 명령을 사용한 뒤 기존 Cursor MCP Plugin 소스를 복원했다. [변경·검수 기록](../work/bugmap-main-map-harness/06-figma/change-log.md)
- Figma 자동 검사는 공식 Mapbox 벡터의 검정·흰색에만 10개 이슈를 기록했다. 검증용 HTML의 Chromium 실행은 이슈 0개였다. 하네스 Figma 단계는 공식 자산 색상 처리에 대한 결정을 기다린다. [재개 지점](../work/bugmap-main-map-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 메인 지도 자동 검수 완료

- 승인된 공식 Mapbox SVG와 기존 Figma 프레임을 유지하면서 하네스에 자산 해시, 원격 벡터 경로·구조, 불투명도와 흑백 페인트 검사를 추가했다. 검사 범위는 등록된 로고 하위 레이어다. 기존 UI 토큰 규칙과 PNG 자산 검사를 회귀 테스트로 확인했다.
- [Figma 검사](../work/bugmap-main-map-harness/07-validation/figma-lint.json)는 410개 노드와 공식 로고 페인트 12개를 검사해 이슈 0건이었다. [웹 검사](../work/bugmap-main-map-harness/07-validation/web-lint.json)는 승인 시안과 390×844 Chromium 캡처의 임계값 초과 변경 픽셀 0개, 이슈 0건이었다. 전체 하네스 테스트 44개 통과.
- 저장한 실제 Figma 캡처와 노드에서 요구사항 8개를 대조했다. 새 원격 내보내기는 연결 문제로 수행하지 못했다. 사람의 최종 검수 기록과 승인이 남아 있다. [최종 검수 보고서](../work/bugmap-main-map-harness/07-validation/report.md) · [재개 지점](../work/bugmap-main-map-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 메인 지도 개발 인계 준비

- 최종 검수 승인 `822647ec-23c4-4aa6-855c-6fb6a37f8406`을 확인했다. [개발 인계서](../work/bugmap-main-map-harness/08-handoff/HANDOFF.md)에 Figma 41:81, HOME-01~08, 구현 메모, 공개 위치와 기록 묶음 흐름, 후속 검증 항목을 연결했다.
- [무결성 매니페스트](../work/bugmap-main-map-harness/08-handoff/manifest.json)의 입력 87개와 출력 1개의 해시, 승인 자산 6개의 원본 바이트, 문서 상대 링크를 대조했다. 공식 Mapbox 로고는 원본 해시와 일치한다.
- 하네스 검사에서 1~7단계 통과를 확인했다. 사람의 최종 인계 수락을 기다린다. [재개 지점](../work/bugmap-main-map-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 메인 지도 디자인 하네스 완료

- 최종 인계 승인 `c3ec40ce-51cd-4157-9011-71f967a0c77c`의 유효성을 확인했다. 실제 하네스 검사에서 8단계 모두 `passed`, `complete: true`였다.
- [Figma 메인 지도 41:81](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=41-81), [최종 개발 인계서](../work/bugmap-main-map-harness/08-handoff/HANDOFF.md), [검수 보고서](../work/bugmap-main-map-harness/07-validation/report.md)를 최종 산출물로 연결했다. [확장 패널과 실제 앱 동작의 후속 범위](../work/bugmap-main-map-harness/08-handoff/open-items.md)를 확인할 수 있다.

## 2026-11-20 — BugMapHarness 내 주변 발견 와이어프레임 준비

- PRD 승인 `9e02aa07-23ee-4e87-8530-39e1f406f67b`을 확인했다. [리서치](../work/bugmap-nearby-discoveries-harness/02-research/sources.md)와 [구조 및 상태 전환](../work/bugmap-nearby-discoveries-harness/03-structure/flows.mmd)을 작성했다. 메인 지도 손잡이에서 확장 패널로 진입하고 ‘지도 보기’로 복귀하는 흐름을 명시했다.
- [전체](../work/bugmap-nearby-discoveries-harness/04-wireframes/captures/nearby-discoveries/default.png)와 [3 km 이내](../work/bugmap-nearby-discoveries-harness/04-wireframes/captures/nearby-discoveries/radius-3km.png) 두 상태를 390×844로 렌더해 확인했다. 검색, 거리 선택, 사진 자리표시자가 있는 공개 기록과 고정 지도 복귀 및 네 탭을 배치했다. [와이어프레임 검수](../work/bugmap-nearby-discoveries-harness/04-wireframes/review.md)
- 사람의 와이어프레임 승인을 기다린다. 사진 자산과 다크 시안은 디자인 시스템 단계, 실제 Figma 연결은 제작 단계에서 진행한다. [재개 지점](../work/bugmap-nearby-discoveries-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 내 주변 발견 다크 시안 준비

- 와이어프레임 승인 `c5706296-4038-4a31-ab68-b0b922a9f66f`를 확인했다. 기존 지도와 같은 검색·선택된 지도 탭을 이어받아 [전체 시안](../work/bugmap-nearby-discoveries-harness/05-design-system/captures/390x844-default.png)과 [3 km 이내 시안](../work/bugmap-nearby-discoveries-harness/05-design-system/captures/390x844-radius-3km.png)을 만들었다. 예시 기록에 정사각형으로 잘라낸 곤충 사진을 사용했다. [사진 출처와 라이선스](../work/bugmap-nearby-discoveries-harness/05-design-system/asset-sources.md)
- 두 390×844 Chromium 캡처에서 검색, 거리 선택, 사진이 포함된 기록 목록 및 고정 지도 복귀를 확인했다. 3.0 km 기록을 포함하고 4.6 km 기록을 제외해 3개에서 2개로 좁혀지는 것을 확인했다. [검수 기록](../work/bugmap-nearby-discoveries-harness/05-design-system/review.md) · [독립 비평](../work/bugmap-nearby-discoveries-harness/05-design-system/critique.md)
- 사람의 디자인 시스템 승인이 남았다. 이후 Figma 상태와 메인 지도 연결을 제작한다. [재개 지점](../work/bugmap-nearby-discoveries-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 내 주변 발견 Figma 제작과 검수

- 디자인 시스템 승인 `0d9f3d9e-b894-4fb0-bec1-725024d4c9b0` 뒤 [전체 50:1081](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=50-1081)와 [3 km 이내 50:1190](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=50-1190)를 Cursor MCP에서 제작했다. Figma에서 기존 지도와 같은 Noto Sans KR을 사용했다. 두 실제 PNG와 연결을 재조회했다. [제작 기록](../work/bugmap-nearby-discoveries-harness/06-figma/change-log.md)
- 실제 Figma 플레이어에서 기존 지도 손잡이 드래그 진입, 거리 선택과 돌아오기, 양쪽 지도 보기를 확인했다. 3.0 km 경계 기록이 포함된다. 기존 지도·Mapbox 로고·로그인 등의 프레임 PNG는 전후 일치했고, 메인 지도 트리는 드래그 연결만 달라졌다. 임시 Cursor 소스 두 파일은 원본으로 복원했다. [보존](../work/bugmap-nearby-discoveries-harness/06-figma/preservation.json) · [검수](../work/bugmap-nearby-discoveries-harness/07-validation/report.md)
- PNG 검사에서 Figma FIT/FILL의 기본 항등행렬을 허용하고 실제 변형·크롭은 거부하도록 보완했다. Figma 205개 노드 이슈 0, Chromium 두 화면 각 승인 PNG 대비 변경 픽셀 0, 하네스 테스트 44개 통과. 사람의 최종 리뷰와 승인이 남았다. [재개 지점](../work/bugmap-nearby-discoveries-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 내 주변 발견 개발 인계 준비

- 최종 검수 리뷰와 승인 `e8e6681f-5942-4dab-b63d-eda663c277d6`을 확인했다. [개발 인계서](../work/bugmap-nearby-discoveries-harness/08-handoff/HANDOFF.md)에 두 390×844 Figma 상태, NEAR-01~06, 반경·공개 위치·검색 상태 공유 기준, 사진 3종과 라이선스, 실기기 확인 항목을 연결했다.
- [무결성 매니페스트](../work/bugmap-nearby-discoveries-harness/08-handoff/manifest.json)의 입력 107개와 출력 1개, 원본과 같은 사진 바이트, 네이티브 PNG 2개, 노드 및 상대 링크를 검증했다. [독립 비평](../work/bugmap-nearby-discoveries-harness/08-handoff/critique.md)
- 하네스에서 1~7단계 통과를 확인했다. 사람의 인계 수락이 남았다. [재개 지점](../work/bugmap-nearby-discoveries-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 내 주변 발견 디자인 하네스 완료

- 개발 인계 수락 `a904e16e-f6e5-4839-947a-5b49ad600bd1`의 유효성을 확인했다. 하네스에서 8단계 모두 `passed`, `complete: true`였다.
- [최종 개발 인계서](../work/bugmap-nearby-discoveries-harness/08-handoff/HANDOFF.md), [기존 지도에서 시작하는 Figma 프로토타입](https://www.figma.com/proto/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=41-81&scaling=scale-down), [검수 보고서](../work/bugmap-nearby-discoveries-harness/07-validation/report.md)를 연결했다. 실제 제품 동작의 [실기기 확인 항목](../work/bugmap-nearby-discoveries-harness/08-handoff/open-items.md)을 인계서에 남겼다.

## 2026-11-20 — BugMapHarness 발견·채집 기록 작성 PRD 준비

- 기존 지도 `41:81`의 기록하기 버튼 `41:443`에서 여는 [작성 화면 PRD](../work/bugmap-record-entry-harness/01-prd/PRD.md)를 작성했다. 촬영·첨부는 합산해 1장 필수와 최대 4장을 제안했다. 발견 위치·공개 범위, 날짜·시간, 선택형 메모, 하단 고정 ‘작성완료’를 정의했다.
- [수용 기준 7개](../work/bugmap-record-entry-harness/01-prd/requirements.csv), 원본 12개 해시, 기존 Figma 버튼 노드를 대조했다. [독립 비평](../work/bugmap-record-entry-harness/01-prd/critique.md)과 하네스 검사 결과를 확인했다.
- 사람의 PRD 승인 이후 리서치와 와이어프레임을 진행한다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — 발견·채집 기록 사진 상한 3장 반영

- 사용자가 촬영과 첨부를 합산해 최대 3장으로 결정했다. [작성 PRD](../work/bugmap-record-entry-harness/01-prd/PRD.md)와 수용 기준을 `0/3장`·`3/3장` 상태로 수정했다. [제품 PRD](../docs/PRD.md)와 [작성 화면 명세](../docs/screens/record-entry.md), [사진 저장 TDD](../docs/TDD.md#62-사진-등록과-재시도)에 1~3장 범위를 반영했다.
- 이전 승인 `59d754f6-e306-4db3-ad62-21b73a801342`는 최대 4장 제안 버전을 기록한다. 변경된 PRD의 사람 승인을 기다린다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 발견·채집 기록 작성 와이어프레임 준비

- 최대 3장 기준의 PRD 승인 `4137d5d0-e65b-4f96-9394-0c84656901ac`을 확인했다. [리서치](../work/bugmap-record-entry-harness/02-research/findings.md)와 [작성 흐름](../work/bugmap-record-entry-harness/03-structure/flows.mmd)에 촬영·첨부 합산, 상한·삭제 후 재추가, 위치 공개와 입력 복구를 정리했다.
- 390×844 [첫 진입 0/3장](../work/bugmap-record-entry-harness/04-wireframes/captures/record-entry/default.png) 및 [입력 완료 3/3장](../work/bugmap-record-entry-harness/04-wireframes/captures/record-entry/ready.png)을 렌더링했다. [전체 폼](../work/bugmap-record-entry-harness/04-wireframes/full-form/captures/record-entry/ready.png)으로 발견 날짜·시간 및 여러 줄 메모까지 확인했다. [검수 기록](../work/bugmap-record-entry-harness/04-wireframes/review.md) · [독립 비평](../work/bugmap-record-entry-harness/04-wireframes/critique.md)
- 사람의 와이어프레임 승인 이후 다크 디자인 시스템을 적용한다. 실제 Figma 프로토타입 동작은 제작 단계에서 검수한다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 발견·채집 기록 작성 다크 시안 준비

- 와이어프레임 승인 `2ba7077f-ee7d-417c-a356-3e3b65c202eb`을 확인했다. 기존 다크 팔레트로 [첫 진입 0/3장](../work/bugmap-record-entry-harness/05-design-system/captures/390x844-default.png)과 [입력 완료 3/3장](../work/bugmap-record-entry-harness/05-design-system/captures/390x844-ready.png)을 제작했다. 사진 3장과 촬영·첨부 비활성, 개별 삭제, 같은 자리에 놓인 ‘작성완료’의 상태가 보인다.
- 두 390×844 Chromium 캡처와 [전체 폼](../work/bugmap-record-entry-harness/05-design-system/captures/full-form/390x1128-ready.png)에서 조작 영역·대비와 날짜·시간·메모를 확인했다. [검수](../work/bugmap-record-entry-harness/05-design-system/review.md) · [독립 비평](../work/bugmap-record-entry-harness/05-design-system/critique.md) · [사진 출처 및 라이선스](../work/bugmap-record-entry-harness/05-design-system/asset-sources.md)
- 사람의 디자인 시스템 승인 이후 편집 가능한 Figma 프레임과 기존 지도 연결을 제작한다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — 발견·채집 기록의 위치 공개 범위 선택 제거

- 사용자가 위치 공개 범위 선택을 제거하기로 했다. [작성 PRD](../work/bugmap-record-entry-harness/01-prd/PRD.md)와 수용 기준을 수정했다. 발견 위치는 필수이고, 새 기록에는 대략적인 공개 위치를 자동 표시하는 안을 문서화했다. 공개 위치 해상도는 후속 제품 결정이다.
- [제품 PRD](../docs/PRD.md), [TDD](../docs/TDD.md), [작성 화면 명세](../docs/screens/record-entry.md)를 같은 기준으로 수정했다. 이전 시안은 해당 버전의 검토 기록이다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)에 PRD 재승인 및 후속 화면 수정 순서를 남겼다.

## 2026-11-20 — 위치 공개 범위 선택을 제거한 작성 와이어프레임

- 수정 PRD 승인 `94ec942b-5954-47c6-aede-c7b069cae9a9`를 확인했다. [리서치](../work/bugmap-record-entry-harness/02-research/recommendations.md)와 [작성 흐름](../work/bugmap-record-entry-harness/03-structure/flows.mmd)에 필수 발견 위치의 GPS·지도 직접 선택과 새 기록의 공개 위치 자동 생성 안을 반영했다.
- 390×844 [첫 진입 0/3장](../work/bugmap-record-entry-harness/04-wireframes/captures/record-entry/default.png)과 [입력 완료 3/3장](../work/bugmap-record-entry-harness/04-wireframes/captures/record-entry/ready.png)을 새로 렌더링했다. [전체 폼](../work/bugmap-record-entry-harness/04-wireframes/full-form/captures/record-entry/ready.png)에서 발견 위치 다음에 날짜·시간과 여러 줄 메모가 이어지는지 확인했다. 두 대표 화면에 날짜·시간과 스크롤 표시가 보이고 작성완료는 같은 위치다. [검수](../work/bugmap-record-entry-harness/04-wireframes/review.md) · [독립 비평](../work/bugmap-record-entry-harness/04-wireframes/critique.md)
- 하네스에서 리서치·구조 통과와 수정 와이어프레임의 재승인 필요 상태를 확인했다. 와이어프레임 승인 후 BugMap 다크 시안에 반영한다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — 위치 공개 범위 선택을 제거한 작성 다크 시안

- 와이어프레임 승인 `f5f36d37-f589-4e50-bc22-536c626a5594`를 확인했다. 기존 BugMap 다크 스타일의 [첫 진입 0/3장](../work/bugmap-record-entry-harness/05-design-system/captures/390x844-default.png)과 [입력 완료 3/3장](../work/bugmap-record-entry-harness/05-design-system/captures/390x844-ready.png)에 필수 발견 위치 한 항목, 날짜·시간, 선택형 메모와 고정 작성완료를 반영했다.
- Chromium 대표 캡처 두 장과 [전체 폼](../work/bugmap-record-entry-harness/05-design-system/captures/full-form/390x1018-ready.png) 두 장에서 승인 좌표, 조작 영역, 대비, 본문 순서와 스크롤 표시를 검수했다. [디자인 시스템](../work/bugmap-record-entry-harness/05-design-system/DESIGN.md) · [검수](../work/bugmap-record-entry-harness/05-design-system/review.md) · [독립 비평](../work/bugmap-record-entry-harness/05-design-system/critique.md)
- 디자인 시스템 승인 후 BugMapHarness에 편집 가능한 작성 화면을 제작하고 메인 지도 진입·복귀와 실제 스크롤을 검증한다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 발견·채집 기록 작성 Figma 제작과 검수

- 디자인 시스템 승인 `177a8516-82fe-4689-a7c0-961bf42cd782`를 확인했다. 기존 BugMapHarness Page 1에 [첫 진입 61:1295](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=61-1295)와 [입력 완료 61:1552](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=61-1552)를 추가했다. 기존 지도 기록 버튼과 뒤로 가기를 연결했다. [제작 기록](../work/bugmap-record-entry-harness/06-figma/change-log.md)
- 실제 Figma 플레이어에서 지도에서 진입하고, 두 상태를 각각 스크롤해 메모 전체와 고정 작성완료를 확인한 뒤 같은 지도로 돌아갔다. 네이티브 303노드 검사 및 390×844 웹 검사에서 이슈 0개였다. [검수 보고서](../work/bugmap-record-entry-harness/07-validation/report.md) · [독립 비평](../work/bugmap-record-entry-harness/07-validation/critique.md)
- 사람의 최종 검수 평가와 승인 후 개발 인계를 진행한다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 발견·채집 기록 작성 개발 인계 준비

- 최종 검수 평가와 승인 `13c15c32-e285-4190-932f-81fbc2ee09e0`가 유효함을 확인했다. [개발 인계서](../work/bugmap-record-entry-harness/08-handoff/HANDOFF.md)에 Figma 두 상태와 지도 연결, ENTRY-01~07 구현 기준, 사진 1~3장과 발견 위치·일시·메모의 저장 흐름을 묶었다.
- 승인 썸네일 3개에 대한 바이트·크기·라이선스 정보와 [실기기 확인 항목](../work/bugmap-record-entry-harness/08-handoff/open-items.md)을 남겼다. [검수 보고서](../work/bugmap-record-entry-harness/07-validation/report.md) · [매니페스트](../work/bugmap-record-entry-harness/08-handoff/manifest.json) · [독립 비평](../work/bugmap-record-entry-harness/08-handoff/critique.md)
- 하네스에서 1~7단계를 통과했다. 사람의 인계 수락이 남았다. [재개 지점](../work/bugmap-record-entry-harness/control/flow.md)

## 2026-11-20 — BugMapHarness 발견·채집 기록 작성 개발 인계 완료

- 개발 인계 수락 `1d0bf29f-0f84-4434-a9ce-790f28e3670f`가 현재 산출물과 일치함을 확인했다. 하네스 1~8단계가 모두 `passed`이며 `complete: true`였다.
- [최종 개발 인계서](../work/bugmap-record-entry-harness/08-handoff/HANDOFF.md)와 [검수 보고서](../work/bugmap-record-entry-harness/07-validation/report.md)를 연결했다. 실제 촬영·GPS·저장 검증과 공개 위치 정밀도 결정은 [제품 확인 항목](../work/bugmap-record-entry-harness/08-handoff/open-items.md)에 있다.

## 2026-11-20 — 개발·배포 워크플로와 Figma 연결 기본값

- [저장소 작업 규칙](../AGENTS.md)에 개발·배포 절차와 Cursor Talk to Figma MCP 우선 사용을 명시했다. [개발·배포 워크플로](../docs/development-workflow.md)에 단계별 산출물, Sol 구현·Astra 독립 검증, 브랜치·커밋 인계, 자동 검사와 사람 승인을 정리했다.
- 저장소의 Expo 앱 진입점, 로그인 버튼 상태, 사용 가능한 검사 명령과 CI 워크플로 파일 유무를 확인했다. 로그인 배경 방식과 실제 인증 제공자 결정, 화면·인증 구현 및 CI 설정 적용이 남아 있다.

## 2026-11-20 — 첫 로그인 지도 배경과 제공자 결정

- 사용자가 메인 발견 지도와 스타일·카메라를 맞춘 정적 Mapbox 스냅샷, iOS·Android 공통 카카오·Google, iOS의 Apple을 선택했다. [제품 PRD](../docs/PRD.md), [인증 TDD](../docs/TDD.md), [로그인 화면 명세](../docs/screens/login.md)에 반영했다.
- [첫 로그인 설계안](../docs/superpowers/specs/2026-11-20-first-login-mapbox-design.md)에 Figma 대상, 정적 배경과 출처, 인증·세션, 수용 기준을 정리했다. 설계 검토와 승인 후 Figma 편집 및 앱·인증 구현을 이어간다.

## 2026-11-20 — 첫 로그인 정책 링크 결정과 Figma 적용

- 사용자가 별도 확인 화면 대신 로그인 하단에서 두 정책을 각각 열 수 있게 하기로 했다. 정책 문서의 게시 주소는 아직 없다. [첫 로그인 화면 명세](../docs/screens/login.md) · [정책 링크 구현 계획](../docs/superpowers/plans/2026-11-20-first-login-policy.md)
- Cursor Talk to Figma MCP로 BugMapHarness 05의 기존 약관 문구를 두 밑줄 링크로 교체했다. 390×844 내보내기와 44px 높이의 두 조작 영역을 확인했다. [Figma 정책 링크](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=80-1815)
- Sol이 앱의 두 정책 링크와 문서별 게시 준비 안내를 구현했다. Astra가 타입 검사와 정책 테스트 10개를 재검증했다. Expo 웹 내보내기와 Chromium에서 각각의 클릭·Enter, 준비 안내와 닫기, 테스트 URL 전달을 확인했다. 코드는 `feat/first-login-policy-code` 브랜치의 `b26c800`에 있다. 실제 정책 주소와 네이티브 기기 검증은 남아 있다. 기존 전체 하네스 검사는 Chromium 연결 시간 초과로 1건 실패했다.

## 2026-11-20 — 첫 로그인 Mapbox 스냅샷과 소셜 인증

- Cursor MCP로 [BugMapHarness 첫 로그인](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=19-2)에 지도 원본을 다시 렌더링한 390×844 Mapbox Standard 스냅샷과 공식 Google G 표시를 반영했다. 원격 노드와 캡처에서 출처 표시, 카카오·Google·Apple 버튼, 기존 약관 링크 두 개를 확인했다. [화면 명세](../docs/screens/login.md)
- Sol로 네이티브 소셜 로그인과 NestJS·SQLite 개발 서버를 구현했다. Astra 검증에서 앱 인증·정책 테스트 24개, 서버 테스트 11개, 앱·서버 타입 검사가 통과했다. 앱과 로컬 서버 간 모의 제공자 로그인, 갱신, 보호 API와 로그아웃을 확인했다. [구현 계약과 검증](../docs/superpowers/plans/2026-11-20-social-login-and-mapbox.md)
- Expo 웹·iOS·Android 번들 생성과 서버 런타임 의존성 검사에서 취약점 0건을 확인했다. 전체 앱 테스트에서 기존 디자인 하네스 Chromium 검사 두 건은 시간 초과와 기준 이미지 누락으로 실패했다.
- 실제 계정 검증에 공개 HTTPS 개발 주소, 카카오·Google·Apple 개발자 등록과 네이티브 기기가 필요하다. 정책 게시 주소와 네이티브 발견 지도 화면이 남아 있다. [서버 설정](../server/README.md)

## 2026-11-20 — 소셜 로그인 공개 HTTPS 개발 환경

- 제공자 등록 전에도 명시적으로 허용한 개발 환경이 시작되게 했다. Astra가 서버 타입 검사, 테스트 12개, 제공자 없는 기본 시작 거부와 명시 허용 시 상태 확인을 검증했다. [인증 서버 실행 안내](../server/README.md)
- Mac 루프백의 인증 서버를 Cloudflare Quick Tunnel로 공개했다. 공개 HTTPS의 `/healthz` 200, 세 로그인 시작 경로의 앱 복귀 응답, state가 없는 콜백 거절을 확인했다. 활성 주소와 키 자리표시자는 Git에서 제외되는 `server/.env`에 있고 같은 주소를 앱의 `.env.local`에 설정했다.
- 카카오·Google·Apple 개발자 콘솔 등록과 해당 계정의 실제 로그인 검증이 남아 있다. 터널의 연결을 유지하면 제공자 환경 값 추가 후 인증 서버만 다시 시작할 수 있다.

## 2026-11-20 — 카카오·Google 개발 인증 설정 적용

- 사용자 요청으로 Apple 설정과 실계정 검증을 보류했다. 카카오와 Google 설정이 들어간 인증 서버를 다시 시작했고, 기존 Cloudflare 터널과 콜백 주소를 유지했다. 공개 HTTPS 상태 확인은 HTTP 200과 `authentication: configured`를 반환했다.
- 실제 제공자 인증 시작 요청에서 카카오는 `KOE004`, Google은 `redirect_uri_mismatch`를 반환했다. 카카오 로그인 사용 설정과 현재 Google 클라이언트의 승인된 리디렉션 URI를 수정한 뒤 실계정 검증을 재개한다. [제공자 설정](../server/README.md)

## 2026-11-20 — 제공자 콘솔 저장 후 재검사

- 같은 공개 HTTPS 서버에서 카카오 인증 시작 응답과 `accounts.kakao.com/login` HTTP 200을 확인했다. 이전 `KOE004`는 재현되지 않았다.
- Google은 같은 서버에서 두 번 검사했으나 `redirect_uri_mismatch`를 반환했다. 서버가 설정된 클라이언트 ID와 예상 Google 콜백 주소를 정확히 보내는 것을 확인했다. 콘솔의 대상 클라이언트 및 승인 URI와 반영 상태 확인이 남았다. 실제 계정 동의 및 앱 세션 발급은 이번 검사 범위 이후다.

## 2026-11-20 — 첫 로그인 앱 화면 구현과 Figma 복구

- Figma는 앱 구현의 시각 기준으로 사용한다는 사용자 설명을 반영했다. Cursor MCP로 [BugMapHarness 05](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=19-2)의 지도·네이버·약관 표시를 복구했다. 다시 내보낸 390×844 PNG는 보관된 시안과 바이트 단위로 일치했다.
- Sol이 실제 Expo 첫 화면에 다크 레이아웃과 지도 일러스트, 공식 제공자 버튼·정책 링크를 구현했다. Mapbox 설정 시 앱이 정적 이미지를 직접 받고, 로고·세 출처 링크를 스크롤 영역 밖에 표시한다. 이미지 로드 실패 시 일러스트로 복귀한다. [로그인 화면 명세](../docs/screens/login.md)
- 전체 테스트 72개, 타입 검사, 웹·iOS·Android 번들 생성, Astra 독립 검사 28개가 통과했다. 웹 390×844·360×800에서 정책 링크와 지도 전환, 실제 이미지와 큰 글자 사용 중 출처 고정을 확인했다. 사용자 결정에 따라 Google 실계정 재검증을 보류했다. [구현 및 검증](../docs/superpowers/plans/2026-11-20-login-screen-app.md)

## 2026-11-20 — 첫 로그인 Git 통합 후보

- `integration/first-login`에 최신 첫 로그인 브랜치를 병합했다. PRD와 화면 명세에 승인된 지도 방향과 현재 앱 동작을 함께 기록했고, TDD와 진행 기록에 양쪽 변경을 반영했다.
- 앱 테스트 72개, 인증 서버 테스트 12개, 앱 타입 검사, 웹 내보내기, Git 공백 검사를 통과했다. 필수 CI 확인과 사람 승인 후 `main`에 반영할 수 있다.

## 2026-11-20 — 로그인 후 발견 지도 구현

- Cursor MCP로 [BugMapHarness 07](https://www.figma.com/design/Dan8qlRM20XPkk7Mtd5riw/BugMapHarness?node-id=41-81)을 확인했다. Sol이 로그인·세션 복구 다음 화면에 서울숲 Mapbox 실지도와 하단 검색·네 탭·위치·기록 조작부를 구현했다. 검색과 버튼은 비활성 상태이며 기존 로그아웃을 유지했다. [화면 명세](../docs/screens/main-map.md) · [구현](../src/features/discovery-map/DiscoveryMapScreen.tsx)
- 웹 390×844·360×800에서 실제 Mapbox 타일, 지도 이동·확대, 조작부 위 SDK 로고와 출처, 지도 스타일 요청 실패 안내를 확인했다. 배포용 웹에서 미리보기 쿼리는 로그인 화면을 열었다. Astra가 발견한 웹 타일 실패 처리와 네이티브 이동 중 오류 표시를 수정했다. [구현 및 검증](../docs/superpowers/plans/2026-11-20-discovery-map-app.md)
- 타입 검사, 전체 테스트 76개, 최종 웹·iOS·Android Metro 번들과 Expo 플러그인 설정을 확인했다. Mapbox 공개 토큰은 현재 작업 폴더의 로컬 환경에 설정했다. iOS·Android 개발 빌드에서 실제 지도 표시·오류 복구와 실계정 로그인 후 전환을 확인해야 한다.

## 2026-11-20 — 첫 로그인과 발견 지도 로컬 main 통합

- 원래 작업 폴더의 `main`에 있던 첫 로그인 커밋과 발견 지도 브랜치 `20525e0`을 통합했다. 진행 기록 충돌은 두 항목을 모두 보존해 해결했다.
- 원래 폴더에서 앱 타입 검사, 전체 테스트 76개, 웹 번들 생성을 통과했다. `npm run web`의 기본 주소에서 첫 로그인과 Mapbox 정적 배경을 확인했고, `?preview=discovery-map`에서 실제 지도와 출처 표시를 확인했다. Mapbox 공개 토큰은 Git에서 제외되는 로컬 설정에 저장했다. 네이티브 실계정 전환 검증은 남아 있다.

## 2026-11-20 — 웹 로그인 버튼과 발견 지도 전환 점검

- 원래 작업 폴더의 웹 개발 서버에서 카카오·Google 버튼을 누르면 발견 지도 미리보기가 열린다. 브라우저 뒤로가기는 첫 로그인으로 돌아오고, 새로고침하면 지도가 다시 표시된다. 미리보기 전환은 인증 세션을 생성하지 않는다. [화면 명세](../docs/screens/main-map.md)
- 카카오 아이콘에 웹용 접근성 속성을 적용했다. Mapbox CSS 설치를 확인하고 Expo 캐시를 초기화해 번들했다. 원래 폴더에서 타입 검사와 전체 테스트 76개, 브라우저에서 두 버튼과 실제 지도, 뒤로가기·새로고침, 해당 콘솔 오류가 재현되지 않는 것을 확인했다. 웹 배포용 번들도 생성했으며, 배포용 웹에서는 미리보기 주소에서도 로그인 화면이 표시됐다.

## 2026-11-20 — 실제 소셜 로그인 환경 확인

- 실제 로그인을 확인하려는 사용자 요청을 반영해 웹 개발 로그인 버튼의 지도 미리보기 연결을 해제했다. 브라우저에서 모바일 전용 안내와 별도 지도 미리보기 주소를 확인했다.
- 기존 공개 HTTPS 인증 서버의 상태 확인이 HTTP 200을 반환해 주소를 원래 작업 폴더의 로컬 앱 설정에 추가했다. 같은 설정의 인증 시작 요청은 카카오 로그인 화면까지 HTTP 200으로 연결됐고, Google은 `redirect_uri_mismatch`를 반환했다. Expo Go는 앱 복귀 주소를 처리할 수 없어 네이티브 개발 빌드에서 실계정 테스트가 필요하다.

## 2026-11-23 — 웹 카카오·Google 실제 로그인 구현

- 원래 작업 폴더의 웹에 카카오·Google OAuth와 HttpOnly 쿠키 세션을 연결했다. 콜백과 세션을 검증하면 발견 지도가 열린다. 모바일 앱은 기존 인증 경로를 사용한다. [웹 구현 계획](../docs/superpowers/plans/2026-11-23-web-social-login.md) · [서버 설정](../server/README.md)
- Sol 구현과 Astra 독립 검증으로 웹·모바일 코드 범위와 쿠키 검증을 확인했다. 서버 통합 테스트 18개, 앱 전체 테스트 82개, 앱·서버 타입 검사가 통과했다. 격리된 브라우저 테스트에서 두 제공자의 완료·취소, 인증 파라미터 정리, 세션 복구와 로그아웃을 검증했다.
- 만료된 개발용 터널을 교체했다. 원래 폴더에서 `http://localhost:8081` 웹과 같은 출처 인증 API를 실행했다. 공개 서버로 시작한 카카오·Google 로그인 화면이 모두 HTTP 200으로 응답했다. 실제 사용자 계정 인증 완료는 확인 전이다.

## 2026-11-24 — 휴대폰·웹 로그인 개발 서버 복구

- 원래 폴더의 웹을 `http://localhost:8081`에서 다시 열었다. 브라우저에서 기존 웹 로그인 세션이 복구됐고, 8082는 휴대폰 개발 빌드에 매니페스트를 제공했다.
- DNS에서 조회되지 않는 임시 HTTPS 터널을 교체하고 기존 인증 서버와 앱 로컬 설정의 상위 주소를 맞췄다. 공개 상태 확인이 HTTP 200을 반환했고 카카오 로그인 화면이 모바일·웹 시작 경로에서 열렸다. 새 주소의 Google 응답은 `redirect_uri_mismatch`다. 제공자 콘솔 등록과 휴대폰 실계정 로그인은 확인 전이다.

## 2026-11-24 — iPhone 로그인 직후 발견 지도 모듈 로딩 수정

- 8082의 실제 iOS 개발 번들에서 모듈 `2916`이 별도 RNMapbox 번들로 지정됐지만, 초기 번들과 별도 응답 모두 그 번호를 등록하지 않는 것을 확인했다. 네이티브 지도에서 SDK를 초기 Metro 번들에 포함하고, Expo Go 검사 뒤에 실행하도록 수정했다. [네이티브 지도](../src/features/discovery-map/DiscoveryMapSurface.native.tsx)
- 수정 후 같은 iOS 서버의 초기 번들이 RNMapbox 모듈을 등록하며 별도 요청을 사용하지 않는 것을 확인했다. 타입 검사와 인증·지도 테스트 38개가 통과했다. iPhone 개발 빌드에서 Reload 후 발견 지도 렌더링은 확인 전이다.

## 2026-11-24 — 웹 로그인과 네이티브 개발 설정 커밋

- 로컬 `main`에 웹 로그인 계획 `17d381d`, 네이티브 개발 빌드 설정과 지도 로딩 수정 `f4b8c38`, 웹 소셜 로그인 구현 `de6f56f`를 커밋했다. [웹 로그인 계획](../docs/superpowers/plans/2026-11-23-web-social-login.md) · [EAS 설정](../eas.json)
- 인증·지도 테스트 38개, 인증 서버 테스트 18개, 앱 타입 검사와 Git 공백 검사가 통과했다. 전체 테스트는 두 차례 모두 82개 중 80개가 통과했고 디자인 하네스의 Chromium 통합 테스트 2개가 실패했다. 웹·iOS 번들 재검사와 실계정 로그인 및 iPhone 지도 렌더링 확인이 남아 있다.

## 2026-11-24 — 디자인 하네스의 Figma 작업 대상 명시

- 새 화면과 상태별 결과물의 기본 위치를 BugMapHarness의 Page 1로 지정하고, 데스크톱 Cursor MCP Plugin과 Cursor Talk to Figma MCP 연결을 작업 지침에 반영했다. 기존 기록 작성 하네스의 대상 파일·페이지와 대조했다. [작업 규칙](../AGENTS.md) · [디자인 하네스 절차](../docs/design-harness.md)

## 2026-11-24 — 관찰 위치와 기록 묶음 선택 요구사항

- [제품 PRD](../docs/PRD.md)에 기록 묶음 선택 패널, GPS와 지도 핀을 통한 위치 입력, 위치 없이 저장한 뒤 위치를 추가하는 흐름을 반영했다. [지도 명세](../docs/screens/main-map.md#기록-묶음-선택), [작성 화면 명세](../docs/screens/record-entry.md#관찰-위치-입력-기준), [디자인 기준](../docs/DESIGN.md#메인-발견-지도), [TDD](../docs/TDD.md#63-공개-위치)의 관련 내용을 맞췄다.
- 사용자가 확인한 Figma 기록 작성 화면의 두 위치 입력 방식을 문서 요구사항에 반영했다. 스키마 상세 설계, 화면 제작과 구현이 남아 있다.

## 2026-11-24 — 09 기록 작성의 위치 선택을 지도로 통합

- [제품 PRD](../docs/PRD.md)와 [기록 작성 화면 명세](../docs/screens/record-entry.md)에 단일 지도 진입, 지도 안 GPS·직접 핀, 확정·취소 동작을 정리했다.
- BugMapHarness 09의 작성 상태 2개에서 중복 위치 버튼을 제거하고, 위치 선택 지도 2개를 배치했다. Cursor 브리지로 네 상태의 캡처를 확인했다. 위치 선택의 프로토타입 연결과 앱 동작 검증은 남아 있다. [시안 링크](../docs/screens/record-entry.md#bugmapharness-09-위치-선택-시안)

## 2026-11-24 — 발견 지도 기록 묶음 선택 패널 개발 인계

- 최종 검증 승인 후 3건 및 4건 이상 상태의 Figma 링크, 상태별 치수와 스크롤·상세 진입 규칙, 접근성·시연 자산을 [핸드오프](../work/bugmap-record-cluster-harness/08-handoff/HANDOFF.md)에 정리했다.
- Figma 진입·복귀와 7건 스크롤, 정확히 4건인 HTML의 마지막 행 ID 수신, 좁은 화면과 200% 글자 배율의 검증을 인계했다. 인계 파일의 해시와 내부 링크, 사진 7장의 원본 일치를 확인했다. 앱의 기록 상세, SDK 출처, 실기기 접근성 및 조회 예외 확인은 [후속 항목](../work/bugmap-record-cluster-harness/08-handoff/open-items.md)에 있다.
- 최종 인계 수락을 확인했다. 공식 검사에서 8단계가 모두 통과했다. [완료 기록](../work/bugmap-record-cluster-harness/control/flow.md)

## 2026-11-25 — 닉네임 설정 Figma 화면 제작과 검증

- BugMapHarness Page 1에 닉네임 설정의 첫 입력 182:551, 저장 가능 182:671, 입력 오류 182:790을 Cursor MCP Plugin으로 추가했다. 실제 플레이어에서 시작하기로 기존 발견 지도 41:81에 도착했다. 기존 로그인·지도와 시작점의 보존을 확인했다. [Figma 제작 기록](../work/bugmap-nickname-harness/06-figma/change-log.md)
- Figma 358개 노드와 두 크기의 웹 시안 여섯 건에서 검사 이슈 0건이다. 작은 화면의 검수 변형을 승인된 Figma 프레임 범위와 구분하도록 하네스 검사를 수정했고 회귀 테스트 15개를 통과했다. 최종 검증의 사람 리뷰와 승인 대기다. [검증 보고서](../work/bugmap-nickname-harness/07-validation/report.md)

## 2026-11-25 — 닉네임 설정 개발 인계 패키지

- 최종 검수 승인 후 세 Figma 프레임, 계정 분기·입력·저장 상태·접근성, 자산, 후속 개발 결정 및 실기기 검증을 인계 문서에 정리했다. 매니페스트 입력·출력 112개와 로컬 상대 링크 189건이 일치했고 독립 검토를 마쳤다. [인계 문서](../work/bugmap-nickname-harness/08-handoff/HANDOFF.md) · [후속 검증](../work/bugmap-nickname-harness/08-handoff/open-items.md)
- 하네스 08 인계 수락을 기다린다. 앱의 인증 분기와 저장은 구현 단계의 범위다.

## 2026-11-25 — 닉네임 설정 개발 인계 수락

- 사람의 인계 수락 `8fe7eca2-672e-4bab-8036-04bdfeba3ac9`가 기록됐고 하네스 검사에서 01~08 모두 통과했다. [인계 문서](../work/bugmap-nickname-harness/08-handoff/HANDOFF.md) · [제품 구현 시 확인할 항목](../work/bugmap-nickname-harness/08-handoff/open-items.md)

## 2026-11-25 — 소셜 가입과 필수 닉네임 설정 연결

- 소셜 가입에서 내부 계정·식별자·세션을 저장하고, 미설정 세션은 닉네임 화면으로 이동시켰다. 첫 저장 후 발견 지도로 진입한다. SQLite 스키마 갱신, 영문 대소문자 무시 유니크 인덱스, 모바일 Bearer 및 웹 쿠키 저장을 적용했다. [기술 계약](../docs/TDD.md#5-주요-api-계약-초안) · [화면 명세](../docs/screens/login.md) · [구현 계획](../docs/superpowers/plans/2026-11-25-nickname-setup.md)
- Cursor MCP Plugin으로 BugMapHarness Page 1의 승인 프레임 3개를 확인했다. 독립 코드 리뷰 후 세션 복구 중 입력 보존과 웹 입력 포커스를 수정했다. 서버 테스트 20개, 프로젝트 테스트 89개, 타입 검사와 Expo 웹 내보내기가 통과했다. 임시 로컬 계정으로 390px 웹 오류·저장 가능 상태를 캡처하고 오류 입력의 포커스, 저장 후 지도 진입, 새로고침 이후 닉네임 복구를 확인했다.
- 실제 제공자 계정과 iOS·Android 실기기, 네이티브 한글 조합 중 UI 동작, Pretendard 적용은 후속 확인 항목이다. 이 화면은 시스템 글꼴을 사용한다. 배포 시 웹 프록시에 닉네임 저장 경로가 필요하다. [웹 인증 설정](../server/README.md)

## 2026-11-25 — 인증 개발 주소 ngrok 고정 도메인 전환

- 계정의 고정 ngrok 주소로 공개 터널을 열고, 인증 서버와 원래 앱 폴더 및 작업 트리의 로컬 인증 주소를 전환했다. [공개 서비스 상태](https://faceless-unit-capable.ngrok-free.dev/healthz)
- 공개 상태 응답 HTTP 200과 카카오·Google 시작 응답의 새 콜백 주소를 확인했다. 제공자 콘솔 등록과 실제 계정 로그인 완료는 확인 전이다.

## 2026-11-25 — 웹 닉네임 세션 서버 버전 맞춤

- localhost:8081 웹은 `displayName`이 포함된 프로필을 기대했지만 포트 18763의 인증 서버는 이전 작업 트리 빌드였다. 동일한 환경 설정과 SQLite DB로 닉네임 기능 브랜치의 빌드를 시작해 스키마 갱신을 적용했다.
- 동일 출처 세션 및 닉네임 경로에서 미인증 401, ngrok 상태 확인에서 HTTP 200과 제공자 구성 상태를 확인했다. 브라우저의 기존 쿠키로 세션 복구와 실제 제공자 로그인을 다시 확인해야 한다.

## 2026-11-25 — 프론트엔드 인증 폴더 정리

- `src/features/auth/` 안에 로그인 화면과 전용 자산, 닉네임 화면, 인증 및 세션 코드를 각각 `login/`, `nickname/`, `session/`으로 옮겼다. `AuthFlow.tsx`는 인증 화면 전환을 담당한다. [프로젝트 구조](../README.md) · [폴더 규칙](../AGENTS.md)
- 하위 폴더의 테스트도 검색하도록 명령을 갱신했다. 프론트엔드 테스트 40개, 타입 검사, Expo 웹 빌드가 통과했다. 네이티브 실기기 실행은 확인하지 않았다.

## 2026-11-26 — ngrok 인증 터널 연결 복구

- 공개 ngrok 도메인이 Expo 웹 포트 8081을 가리켜 카카오 인증 시작 주소가 앱 화면을 다시 표시했다. 동일 도메인을 인증 서버 포트 18763에 다시 연결했고, 공개 상태 응답 HTTP 200과 카카오 로그인 시작 경로의 `kauth.kakao.com` 리다이렉트 HTTP 302를 확인했다. 실제 계정 인증 완료는 미확인이다.

## 2026-11-26 — Prisma PostgreSQL 인증 저장소 전환

- PostgreSQL 17.12·PostGIS 3.7.0을 로컬 Compose로 실행하고 Prisma 7.10.1 인증 마이그레이션을 적용했다. SQLite의 계정 2개·소셜 연결 2개·닉네임 2개를 옮겼다. 기존 SQLite 파일은 읽기 전용으로 사용했고 세션은 재로그인 시 발급한다. [개발 DB 설정](../compose.yaml) · [인증 스키마](../server/prisma/schema.prisma) · [실행 및 이관 안내](../server/README.md)
- 실제 PostgreSQL 서버 테스트 23개, 프론트엔드 테스트 40개, 타입 검사, Compose 설정 검사와 DB 쿼리를 확인했다. 로컬 포트 18763에서 인증 서버를 교체했다. 첫 공개 로그인 시작 확인에서 HTTP 500과 시간 초과가 한 차례 발생했고, 로컬 재확인 및 ngrok 재확인에서 카카오·Google 모두 HTTP 302였다. 실제 제공자 로그인 완료와 실기기 재검증은 남아 있다.

## 2026-11-26 — 백엔드 인증 모듈 구조 정리

- 인증 컨트롤러·모듈·저장소·소셜 연동을 `server/src/auth/`로 옮기고, 인증 저장소와 SQLite 이관 스크립트의 Prisma 연결을 `server/src/database/prisma.mts`로 통합했다. [서버 구조](../server/README.md#서버-구조)
- 실제 PostgreSQL 임시 스키마에서 서버 테스트 23개와 루트 타입 검사가 통과했다. 실행 중인 로컬 인증 프로세스의 재시작과 실제 제공자 로그인은 이번 검증 범위 밖이다.

## 2026-11-26 — 마이페이지 디자인 하네스 PRD 초안

- 기본 프로필 이미지와 닉네임 수정, 관찰·채집 건수와 최근 기록, 내 커뮤니티 글 목록을 요구사항 및 수용 조건에 정리했다. [마이페이지 하네스](../work/bugmap-my-page-harness/README.md)
- 하네스 검사에서 PRD 승인 가능 상태를 확인했다. 사람 승인 후 리서치를 진행하며 Figma 구성과 캡처 검증은 이후 단계에 남아 있다. [재개 안내](../work/bugmap-my-page-harness/control/flow.md)

## 2026-11-26 — 마이페이지 구조·와이어프레임

- 승인된 PRD로 리서치와 화면 구조를 정리하고 내 기록·내 커뮤니티 글·닉네임 수정의 15개 상태를 390×844 와이어프레임으로 생성했다. [리서치](../work/bugmap-my-page-harness/02-research/recommendations.md) · [캡처 검수](../work/bugmap-my-page-harness/04-wireframes/review.md)
- PNG에서 최근 기록 첫 행의 초기 노출과 두 줄 글 제목 아래의 게시일·분양 상태를 확인했다. 하네스에서 구조가 통과했으며 와이어프레임은 사람 승인 대기다. 실제 조작과 Figma 제작·캡처 검증은 후속 단계에 남아 있다.

- 2026-11-26 추가 · 글이 6개 이상인 첫 화면에서 네 행 전체와 다섯째 행 상단 28px을 표시하는 와이어프레임을 추가했다. 390×844 캡처를 직접 검토했다. 실제 스크롤은 후속 검증 범위다. [캡처](../work/bugmap-my-page-harness/04-wireframes/captures/my-posts/many-posts.png)

- 2026-11-26 추가 · 내 기록에도 6개 이상일 때 다섯째 행 상단 28px이 보이는 첫 화면을 추가하고 390×844 캡처를 검수했다. 와이어프레임은 사람 승인 대기이며 실제 스크롤 검증은 후속 단계에 남아 있다. [내 기록 캡처](../work/bugmap-my-page-harness/04-wireframes/captures/my-records/many-records.png)

## 2026-11-26 — 마이페이지 디자인 시스템

- 기존 BugMap 다크 테마로 내 기록·내 커뮤니티 글·닉네임 수정의 시각 기준과 문구를 정리했다. 17개 기본 상태와 한글 12자 닉네임 예시의 390×844 캡처를 생성했다. [디자인 기준](../work/bugmap-my-page-harness/05-design-system/DESIGN.md) · [캡처 검수](../work/bugmap-my-page-harness/05-design-system/review.md)
- 두 목록의 다섯째 행 상단 28px, 긴 닉네임과 편집 아이콘 간격, 대표 사진 및 색 대비를 확인했다. 디자인 시스템은 사람 승인 대기다. Figma 구성과 실제 스크롤·편집 검증은 이후 단계에 남아 있다.

- 2026-11-26 추가 · 두 목록 탭에 전체 건수를 표시하는 디자인을 반영하고 18개 캡처를 다시 생성했다. 다건 예시와 빈 목록 표시를 직접 확인했다. [캡처 검수](../work/bugmap-my-page-harness/05-design-system/review.md#목록-탭-전체-건수)

- 2026-11-26 추가 · Cursor 채널에서 Page 1과 기존 지도 프레임을 조회했다. Figma 이미지 검사용 사진 5장의 파일 크기·SHA-256·264×264 치수를 대조해 [자산 매니페스트](../work/bugmap-my-page-harness/05-design-system/assets-manifest.json)를 추가했다. 기존 디자인 시스템 승인은 입력 변경으로 재승인이 필요하며 Figma 화면 제작은 남아 있다.

## 2026-11-26 — 마이페이지 Figma 프레임과 검증

- BugMapHarness Page 1에 편집 가능한 390×844 프레임 17개를 추가하고 기존 지도 마이 탭에서 내 기록으로 연결했다. 두 목록의 건수와 다섯째 행 상단 28px을 네이티브 캡처에서 확인했다. [Figma 제작 기록](../work/bugmap-my-page-harness/06-figma/change-log.md)
- Figma 노드 963개와 사진 매핑 14개에서 lint 이슈 0개를 확인했다. 화면별 승인 캡처 탐색과 SVG 대비 검사 보완 후 웹 17개가 이슈·픽셀 차이 없이 통과했고 하네스 테스트 49개가 통과했다. [검증 보고서](../work/bugmap-my-page-harness/07-validation/report.md)
- 독립 비평에서 발견한 재시도와 저장 중간 상태 등의 프로토타입 연결을 보완하려 했으나 Figma 데스크톱이 연결 시간 초과를 반환했다. 기존 17개 노드 트리와 PNG가 유지되고 임시 Cursor 소스가 복원된 것을 확인했다. 클라우드 동기화와 실제 플레이어 검증은 남아 있다.

- 2026-11-26 추가 · 내 기록·내 커뮤니티 글 와이어프레임에서 중복 목록 제목을 제거했다. 기본과 다건 상태 모두 첫 행이 y=340에서 시작하며 두 다건 목록의 다섯째 행 상단 28px을 유지한다. 390×844 캡처를 갱신했고 와이어프레임 재승인 뒤 디자인 시스템과 Figma에 반영할 예정이다. [내 기록](../work/bugmap-my-page-harness/04-wireframes/captures/my-records/default.png) · [내 커뮤니티 글](../work/bugmap-my-page-harness/04-wireframes/captures/my-posts/many-posts.png)

- 2026-11-26 추가 · 승인된 와이어프레임의 목록 제목 제거와 28px 시작 간격을 디자인 시스템에 반영했다. 390×844 캡처 18개를 재생성했으며 두 목록의 건수와 다섯째 행 28px을 검증했다. 수정된 디자인 시스템은 재승인 대기다. [캡처 검수](../work/bugmap-my-page-harness/05-design-system/review.md)

- 2026-11-26 추가 · 두 목록 제목 제거와 첫 행 시작점 통일을 기존 Figma 프레임에 반영했다. 루트 17개와 사진 매핑·상호작용을 보존했고 목록 캡처 11개를 갱신했다. 노드 952개에서 검사 이슈 0건, 웹 17개에서 픽셀 차이 0을 확인했다. 클라우드 동기화와 기존 프로토타입 보완 검증은 남아 있다. [검증 보고서](../work/bugmap-my-page-harness/07-validation/report.md)

- 2026-11-26 추가 · Cursor 채널 `a96g4sav`로 Page 1과 기존 노드를 다시 확인했다. Figma 반응 저장은 10초 연결 시간 초과로 적용되지 않았다. 17개 노드 트리·반응·PNG·사진이 유지되고 임시 소스가 복원됐다. 플레이어에서 지도는 열렸으나 자동화 클릭이 실패해 마이 전환과 스크롤은 미검증이다. [검증 보고서](../work/bugmap-my-page-harness/07-validation/report.md)

- 2026-11-26 추가 · Figma Present 실제 조작에서 지도→마이, 다건 목록 양방향 전환 및 각각 여섯째 항목까지의 스크롤과 고정 하단 메뉴를 확인했다. 탭 재선택과 닉네임 취소 시 기본 목록으로 이동하는 동작을 재현했다. [검증 보고서](../work/bugmap-my-page-harness/07-validation/report.md)

- 2026-11-26 추가 · 새 채널 `kzc48eit`에서 프로토타입 반응 수정에 성공했다. Figma 플레이어에서 탭 재선택, 닉네임 편집 취소와 스크롤 위치 보존, 저장 중·성공, 커뮤니티 글 재시도를 검증했다. 기록 재시도는 노드에서 확인했다. 저장 완료 예시의 출발 탭 복귀와 외부 동기화 확인은 남아 있다. [검증 보고서](../work/bugmap-my-page-harness/07-validation/report.md)

## 2026-11-26 — 마이페이지 핸드오프

- 유효한 7단계 승인으로 Figma 17개 화면, 구현·접근성 기준, 자산 출처 및 미해결 항목을 포함한 핸드오프를 생성했다. [핸드오프](../work/bugmap-my-page-harness/08-handoff/HANDOFF.md) · [검증할 항목](../work/bugmap-my-page-harness/08-handoff/open-items.md)
- 하네스 검사에서 최종 사람 승인 대기를 확인했다. 제품 구현 및 배포는 별도로 남아 있다.

- 2026-11-26 최종 · 마이페이지 핸드오프 승인 기록을 확인했고 하네스 8개 단계 모두 통과했다. 제품 구현·배포 및 미검증 항목은 [최종 핸드오프](../work/bugmap-my-page-harness/08-handoff/HANDOFF.md)에 인계했다.

## 2026-11-26 — 후속 기능 Prisma 모델 초안

- 발견·채집 기록, 사진, 자유게시판·댓글, 분양·사진, 문의방·메시지, 요청 중복 방지와 후속 작업 모델 11개를 추가했다. 발견 위치를 선택 필드로 두고 정확 좌표와 공개 좌표를 구분했다. [Prisma 스키마](../server/prisma/schema.prisma) · [SQL 제약과 인덱스](../docs/TDD.md#42-postgresql-스키마-초안)
- Prisma 스키마 검증과 SQL 미리보기, 서버 빌드 및 PostgreSQL 인증 테스트 23개가 통과했다. 새 모델의 마이그레이션과 DB 적용, 계정 삭제용 사용자 열, 기능 통합 검증은 이후 작업이다.

## 2026-11-26 — 맥 다운 이후 발견·채집 기록 작업 확인

- `feat/record-entry`의 구현 커밋 `a7e3323`, 지도 묶음 표시 수정 커밋 `417efb8`, 기존 Prisma 설정과 리뷰 수정분이 포함된 미커밋 파일 22개를 확인했다. 이전 세션은 리뷰 수정 이후 서버와 웹을 재검증하는 중에 끊겼다. [구현 계획](../docs/superpowers/plans/2026-11-26-record-entry-and-discovery.md)
- 현재 작업 트리의 타입 검사와 `npm test` 99개가 통과했다. 리뷰 수정분의 PostGIS·SeaweedFS 서버 통합 테스트, 실제 웹 흐름 및 실기기 검증은 남아 있다.

## 2026-11-26 — 발견·채집 기록 리뷰 수정과 재검증

- 저장 응답 유실 후 인증 오류가 나도 같은 요청 키를 유지하도록 수정했다. 썸네일 읽기 실패 시 서명 URL 갱신, 묶음이 열렸을 때 지도 제스처 잠금, 상세 복귀 시 목록 스크롤과 포커스 복원을 확인했다. 로컬 사진 저장소는 루프백에 바인딩하고, 정리 작업은 한 번의 순회 동안 만료 기준 시각을 고정해 실패한 항목을 다시 처리할 수 있게 했다. [재시도 계약](../docs/TDD.md) · [로컬 저장소 설정](../server/README.md#로컬-사진-저장소)
- 타입 검사, `npm test` 100개, 실제 PostGIS·SeaweedFS 서버 테스트 34개, OpenAPI 생성 일치 검사와 웹·iOS·Android 번들 내보내기가 통과했다. 웹 390×844에서 두 테스트 계정으로 사진 3장 첨부, 응답 유실 및 `401` 뒤 단일 기록 저장, 다른 계정의 비공개 기록 `404`, 4건 묶음 스크롤·포커스 복귀, 실패한 썸네일 재로딩을 확인했다. [작성 재시도](../work/bugmap-record-entry-verification/2026-11-26/entry-retry.png) · [지도 묶음](../work/bugmap-record-entry-verification/2026-11-26/cluster-four-records.png) · [다른 계정의 공개 상세](../work/bugmap-record-entry-verification/2026-11-26/viewer-detail.png)
- iOS·Android 실기기 카메라·GPS·키보드, 큰 글자, 기기에서의 서명 URL 접근 검증이 남아 있다.

## 2026-11-26 — Expo 웹 세션 502 복구

- Expo 프록시의 대상 포트 `18763`에서 인증 서버가 중지된 것을 확인하고 `npm --prefix server start`로 시작했다. 로컬 인증 `/healthz`는 `200`, 로그인 쿠키 없이 요청한 Expo `/v1/auth/web/session`은 `401`을 반환했다. 실제 계정 로그인과 공개 ngrok 경로는 확인하지 않았다.

## 2026-11-26 — iOS 개발 빌드 ExpoLocation 복구

- 기존 iOS Pods에 `ExpoLocation`이 없었다. Expo prebuild의 폴더 재생성을 중단하고 백업한 로컬 iOS 프로젝트 파일 23개를 복원했다. `app.json`의 카메라·사진·위치 권한 문구를 로컬 `ios/app/Info.plist`에 적용했고, `pod update ExpoFileSystem --no-repo-update`로 네이티브 의존성을 동기화했다.
- 기기용 Xcode 빌드 및 iPhone 설치가 성공했다. 빌드 바이너리에서 `ExpoLocation` 심볼과 위치 권한 문구를 확인했고, 실기기에서 앱 실행 프로세스와 LAN Metro 응답을 확인했다. 앱 화면과 카메라·GPS 조작은 실기기에서 추가 확인이 필요하다.

## 2026-11-26 — 앱 Google 로그인 ngrok 연결 오류 진단

- 오류의 ngrok 대상은 `localhost:18673`이고, `server/.env`와 `.env.local`의 인증 서버 포트는 `18763`이다. 로컬 리스너 목록에서 두 포트 모두 수신 프로세스가 없었다. [서버 실행 가이드](../server/README.md)
- Prisma 생성과 서버 빌드는 통과했다. 에이전트 세션에서 PostgreSQL `127.0.0.1:55432` 접근이 `EPERM`으로 차단되어 서버 기동 및 터널 전환은 미완료다. Mac 터미널에서 서버 시작, 기존 ngrok 터널의 대상 포트 수정, 공개 `/healthz` 및 실기기 로그인 확인이 남아 있다.

## 2026-11-26 — Google 로그인 반환 오류 후속 진단

- 서버 포트 `18763`과 ngrok 리스너가 실행 중이다. 공개 `/healthz`는 `ready`를 반환했고, 앱의 Google 시작 경로는 `accounts.google.com`으로 HTTP 302를 반환했다. 테스트용 취소 응답은 HTTP 303으로 올바른 `bugmap://auth/callback`과 일치하는 `state`를 반환했다.
- 모바일·웹 인증 클라이언트 테스트 22개가 통과했다. 실제 계정 선택 후 기기로 반환되는 응답은 미확인이다. 이 세션의 CoreDevice 연결 확인이 초기화 시간 초과로 실패했다.

## 2026-11-26 — iPhone 기존 Google 계정과 기록 저장 진단

- iPhone에서 기존 Google 계정 선택 후 앱 콜백 확인 오류가 발생했다. Mac에서 성공한 로그인은 카카오였다. 별도 브라우저에서 실제 Google 인증이 공개 서버를 거쳐 `state`, `code`가 있는 앱 주소를 HTTP 303으로 반환하는 것을 확인했다. 개발 앱에 콜백 거절 사유만 기록하도록 추가했다. 기존 계정의 iPhone 재현 사유는 미확인이다. [모바일 인증 클라이언트](../src/features/auth/session/authClient.ts)
- 현재 환경으로 실제 서명 URL을 발급해 업로드 주소가 `http://127.0.0.1:8333`임을 확인했다. HTTPS 주소를 주입한 서명 검증에서 업로드·조회 URL이 해당 출처를 사용했다. [실기기 사진 저장소 설정](../server/README.md#로컬-사진-저장소)
- 테스트 101개, 타입 검사, iOS 번들 내보내기, Compose 설정 검사가 통과했다. 로컬 PostgreSQL과 Docker 소켓 접근이 차단돼 기존 닉네임 통합 테스트, 저장소 터널 연결, 실기기 재검증은 남아 있다.

## 2026-11-26 — iPhone Google 로그인 프래그먼트 처리

- 실기기 진단 로그 `fragment`를 확인했다. 앱은 반환 주소 끝의 빈 `#`를 허용하고 값이 있는 프래그먼트를 계속 거절한다. 서버의 모바일 리다이렉트에는 빈 `#`를 지정해 이전 주소의 프래그먼트 상속을 막는다. [모바일 로그인 계약](../docs/TDD.md#현재-모바일개발-서버-연결)
- 수정 전 재현과 수정 후 통과를 앱·서버 테스트에서 확인했다. 인증 클라이언트 24개, 서버 회귀 테스트, 타입 검사와 서버 빌드가 통과했다. 실행 중인 Mac 인증 서버 재시작과 기존 Google 계정의 iPhone 로그인 재검증은 남아 있다.

## 2026-11-26 — 실기기 기록용 개발 사진 프록시

- 사용자가 iPhone Google 로그인 성공을 확인했다. 업로드·조회 URL이 여전히 Mac의 `127.0.0.1:8333`으로 발급되는 것을 재현했다. 기존 ngrok 주소를 사용하도록 개발 전용 사진 프록시를 추가하고 로컬 `server/.env`에서 활성화했다. SeaweedFS는 루프백에 유지한다. [개발 프록시 설정](../server/README.md#로컬-사진-저장소) · [구현 계획](../docs/superpowers/plans/2026-11-26-development-media-proxy.md)
- 서버 빌드, 프록시·OpenAPI 테스트 4개, 앱 기능 테스트 53개, 타입 검사와 OpenAPI 생성 일치 검사가 통과했다. 현재 설정으로 업로드·조회 URL 모두 기존 HTTPS 출처로 발급됨을 확인했다. 전체 테스트 102개 중 디자인 하네스 브라우저 테스트 2개가 로컬 리스너 제한이 있는 환경에서 실패했고, SeaweedFS 통합 테스트는 PostgreSQL 접속 `EPERM`에 막혔다. Mac 서버 재시작과 iPhone에서의 사진 업로드·기록 저장·조회 확인이 남아 있다.

- 사용자가 기존 Google 계정 로그인과 iPhone에서의 발견·채집 기록 저장 성공을 확인했다. 저장한 기록을 다시 열었을 때 사진이 표시되는지는 별도로 확인하지 않았다.

## 2026-11-26 — 발견 지도 GPS와 기록 마커

- 메인 GPS 버튼을 기기 위치 조회·지도 이동에 연결했다. 메인과 작성 지도에 하늘색 핀과 흰 테두리를 적용했다. 묶음에는 닉네임 화면과 같은 Lucide `Bug` 아이콘과 건수를 표시하고, 선택한 묶음은 밝은 녹색, 개별 기록은 흰색으로 바꿨다. [메인 지도 명세](../docs/screens/main-map.md) · [작성 지도 명세](../docs/screens/record-entry.md)
- 앱 기능 테스트 57개, 타입 검사, 웹·iOS 번들 내보내기, Mapbox 스타일과 선택·해제 색상 검증이 통과했다. 전체 테스트 106개 중 디자인 하네스 브라우저 테스트 2개가 실패했다. 로컬 브라우저 연결과 리스너가 제한돼 앱 화면 캡처를 얻지 못했다. 실제 GPS와 마커 렌더링의 브라우저·iPhone 확인은 남아 있다.

## 2026-11-26 — iPhone 묶음 아이콘과 GPS 대비 보정

- 사용자 iPhone 캡처 `BugMapMain.png`에서 묶음 아이콘이 빠지고 현재 위치 핀이 어둡게 표시된 것을 확인했다. iOS Mapbox 로더가 처리하는 이미지 소스 객체로 곤충 아이콘을 전달했다. 선택한 묶음·개별 기록에 BugMap 연두색을 적용하고, 위치 핀을 밝은 하늘색 중심과 굵은 흰 링, 어두운 외곽선으로 키웠다. 야간 지도에서 원 레이어의 조명 설정을 조정했다. [지도 시각 기준](../docs/DESIGN.md#메인-발견-지도)
- 제공된 캡처 위에 합성한 시안에서 대비를 확인했다. 앱 기능 테스트 58개, 타입 검사, 웹·iOS 번들 생성, Mapbox 스타일 검증이 통과했다. 전체 테스트 107개 중 디자인 하네스 브라우저 테스트 2개가 이전과 같이 실패했다. CoreDevice 연결 확인이 시간 초과돼 수정 후 iPhone 화면은 확인하지 못했다.

## 2026-11-26 — 기록 수에 따른 마커 가운데 정렬

- 웹·네이티브 발견 지도에서 곤충 아이콘과 건수를 하나의 라벨로 가운데 정렬했다. 개별 기록에는 같은 곤충 아이콘만 표시한다. [메인 지도 명세](../docs/screens/main-map.md)
- Mapbox 라벨 배치 코드로 개별 기록과 한 자리·두 자리 묶음의 중심을 확인하고, 사용자 캡처 위에 합성한 시안으로 배치를 확인했다. 앱 기능 테스트 60개, 타입 검사, 웹·iOS 번들 생성이 통과했다. 전체 테스트 109개 중 기존 디자인 하네스 브라우저 테스트 2개가 실패했다. 수정 후 iPhone 화면 확인은 남아 있다.

## 2026-11-26 — 기록 묶음 숫자 높이 조정

- 곤충 아이콘과 숫자의 가로 위치를 유지하면서 묶음 숫자만 2px 위로 올렸다. [메인 지도 디자인 기준](../docs/DESIGN.md#메인-발견-지도)
- Mapbox 라벨 배치 코드와 캡처 합성 시안으로 가로 위치와 숫자 높이를 확인했다. 앱 기능 테스트 60개, 타입 검사, 웹·iOS 번들 생성이 통과했다. 수정 후 iPhone 화면 확인은 남아 있다.

## 2026-11-26 — 기록 묶음 숫자 글꼴

- 숫자에 12px Open Sans Semibold를 적용했다. 중앙 정렬에 쓰이는 라벨과 표시용 라벨에 동일한 글꼴을 적용하고 2px 위쪽 이동을 유지했다. [메인 지도 디자인 기준](../docs/DESIGN.md#메인-발견-지도)
- 앱 기능 테스트 60개, 타입 검사, 웹·iOS 번들 생성이 통과했다. Mapbox 라벨 배치 코드로 두 라벨의 가로 위치가 일치함을 확인했다. 수정 후 iPhone 화면 확인은 남아 있다.

## 2026-11-26 — 세 자리 이상 기록 묶음 표시 확인

- 현재 묶음의 `99`, `100`, `999`, `1k` 표기를 예시로 정리했다. 설치된 웹 Mapbox의 축약 로직과 화면 내 1,000건 조회 한도를 코드로 검증했다. 예시는 실기기 캡처가 아니다. [묶음 건수 배치 예시](../work/bugmap-marker-count-preview/cluster-counts.html)

## 2026-11-26 — NestJS Swagger UI

- `SWAGGER_ENABLED=true`로 서버를 시작하면 `/docs`와 `/docs-json`에서 발견 기록과 사진 API를 확인할 수 있다. 서버 문서와 SDK 내보내기에 같은 OpenAPI 생성 코드를 사용한다. [서버 실행 방법](../server/README.md#swagger-api-문서) · [OpenAPI 생성 코드](../server/src/openapi/records-openapi.mts)
- 서버 빌드, Swagger 응답과 기본 비활성화 테스트 3개, `npm run api:check`가 통과했다. 전체 서버 테스트는 12개 통과, 1개 건너뜀, 테스트 DB 설정이 필요한 27개 실패였다. 이 환경에서 루프백 연결이 `EPERM`으로 제한돼 실행 중인 서버와 브라우저에서의 확인은 남아 있다.
- Swagger 접속 명령과 문서 경로를 README 및 서버 코드에서 확인했다. `server/.env`에 설정된 포트 `18763`에 연결되지 않아 실행 화면 확인은 남아 있다.

## 2026-11-26 — Swagger 포트 충돌 확인

- 기존 BugMap Node 프로세스가 `127.0.0.1:18763`을 사용 중임을 확인했다. `PORT=18764`로 별도 실행을 시도했으나 작업 환경의 로컬 PostgreSQL 연결이 `EPERM`으로 차단됐고, 기존 포트의 브라우저 탐색도 시간 초과됐다. 터미널에서 재시작 후 [Swagger UI](http://127.0.0.1:18763/docs) 확인이 남아 있다.

## 2026-12-03 — Swagger 변경사항 커밋 검증

- [Swagger 문서와 서버 설정](../server/README.md#swagger-api-문서)을 커밋하기 전 `npm run api:check`, Swagger 테스트 3개, `git diff --check`를 실행해 통과했다. 실행 중인 서버의 브라우저 확인은 남아 있다. Codex 샌드박스 설정 변경은 별도 커밋에 담았다. [Codex 설정](../.codex/config.toml)

## 2026-12-04 — 프론트엔드 디자인 인계 지침

- 프론트 구현 시 `work/<프로젝트>/08-handoff/HANDOFF.md`를 시작점으로 삼고 BugMapHarness 프레임과 캡처를 대조하도록 [작업 규칙](../AGENTS.md)과 [개발 워크플로](../docs/development-workflow.md#프론트엔드-디자인-인계)를 갱신했다. [마이 페이지 인계서](../work/bugmap-my-page-harness/08-handoff/HANDOFF.md)의 하네스 검사가 통과했다. Cursor MCP의 실시간 연결은 이 세션의 승인 정책에 막혔다. 마이 페이지 프론트·백엔드 구현과 실제 제품 검증은 남아 있다.

## 2026-12-04 — 마이 페이지 P1 구현

- `feat/my-page`에 본인 기록 조회·관찰 및 채집 집계, 닉네임 수정, 위치 없는 본인 기록의 위치 추가를 구현했다. 승인된 내 기록 화면과 닉네임 수정 화면을 연결하고 OpenAPI와 앱 SDK를 갱신했다. 커뮤니티 글 탭은 인계서의 P2 범위에 남겼다. [구현 계획](../docs/superpowers/plans/2026-12-04-my-page.md) · [마이 화면](../src/features/records/mine/MyRecordsScreen.tsx) · [API 명세](../openapi/bugmap.json)
- 앱 기능 테스트 64개, 서버의 OpenAPI·닉네임 검증 4개, 앱 타입 검사, OpenAPI·SDK 일치 검사와 웹·iOS·Android 번들 생성이 통과했다. 모의 API를 연결한 Chromium 390×844에서 Pretendard 로딩, 다섯째 행 28px 노출, 닉네임 편집의 저장·취소·뒤로 가기와 상세에서 목록 복귀를 확인했다. PostgreSQL 통합 테스트 3개는 `127.0.0.1:55432` 연결의 `EPERM`으로 중단됐다. Cursor MCP 실시간 대조와 실기기 키보드·스크린 리더·실제 데이터 흐름 검증은 남아 있다.

## 2026-12-04 — 화면 구현 승인과 수정 컨텍스트

- Cursor MCP의 라이브 프레임 확인, 로컬 사용자 승인, 승인 이후 라이브 재확인을 화면 기능의 구현·수정 조건으로 추가했다. 신규 CLI·기존 CLI·플러그인 테스트 20개와 마이 페이지의 기존 디자인 하네스 8단계 검사가 통과했다. [작업 규칙](../AGENTS.md) · [구현 승인 명령](../tools/design-harness/README.md#화면-구현-승인)
- 마이 페이지의 이전 캡처 기반 구현과 실시간 연결 차단을 [수정 컨텍스트](../work/bugmap-my-page-harness/implementation/CONTEXT.md)에 기록했다. 연결 재시도는 세션의 MCP 승인 정책으로 거부돼 실제 작업 요청 및 사용자 승인은 대기 중이다.
- 마이 페이지 구현을 `565d7a1`에 저장했다. 구현 승인 하네스와 수정 컨텍스트는 별도 커밋으로 묶었다. 커밋 전 앱 기능 64개, 하네스 관련 20개, OpenAPI 3개 테스트와 타입 검사, OpenAPI·SDK 일치 검사가 통과했다.

## 2026-12-04 — 마이 페이지 라이브 조회 및 수정 승인 요청

- Cursor MCP로 BugMapHarness `Page 1`의 마이 프레임 17개와 라이브 캡처를 확인했다. 하네스 8단계 검사 통과 후 내 기록·닉네임 수정 12개 프레임을 대상으로 요청 `38b0ff27-1db2-4131-b0bd-6a2195ef4a42`를 발급했다. [수정 컨텍스트](../work/bugmap-my-page-harness/implementation/CONTEXT.md)

## 2026-12-04 — 마이 페이지 P1 시안 차이 수정

- 로컬 승인 후 라이브 프레임 12개를 재조회했고 `implementation-check`가 통과했다. 내 기록 스켈레톤, 닉네임 수정 포커스·오류·재시도 및 상단 저장 알림을 구현했다. [내 기록 화면](../src/features/records/mine/MyRecordsScreen.tsx) · [닉네임 수정 화면](../src/features/records/mine/EditNicknameScreen.tsx)
- 앱·하네스 테스트 116개와 로컬 서버 테스트 44개, 타입·OpenAPI 검사, 웹·iOS·Android 번들 생성이 통과했다. 모의 API를 사용한 Chromium에서 로딩·오류·빈 목록과 닉네임 수정 상태를 확인했고, 취소·저장 시 스크롤이 유지됐다. 실기기 키보드·스크린 리더 및 실제 로그인 세션을 통한 검증은 남아 있다. [검증 내역](../work/bugmap-my-page-harness/implementation/CONTEXT.md)

## 2026-12-04 — 마이 페이지 웹 서버 갱신 및 승인 범위 확대

- 웹 프록시가 이전 API 프로세스로 연결돼 닉네임 수정 요청 404와 집계 필드 누락이 발생했다. 최신 빌드로 로컬 API를 재시작했고 웹 프록시의 기록·닉네임 경로 응답과 로컬 PostgreSQL 서버 테스트 43개를 확인했다. 미디어 테스트 1개와 실제 사용자 세션 확인은 이번 실행에서 남아 있다.
- 두 탭 구현을 포함한 승인 요청 `21d68372-7d75-4ce6-bf1f-23d6057560a7`을 라이브 프레임 17개로 생성했다. 사용자 승인 및 라이브 재확인 후 커뮤니티 글 조회·상세를 구현한다. [수정 컨텍스트](../work/bugmap-my-page-harness/implementation/CONTEXT.md)

## 2026-12-04 — 구현 하네스와 마이 페이지 첫 적용

- 제품 승인 명령을 디자인 CLI에서 분리했다. 마이 페이지의 기존 승인과 라이브 프레임 17개가 새 CLI에서 `ready`를 반환했다. 디자인 하네스 8단계 검사는 통과했다. [구현 하네스](../tools/implementation-harness/README.md)
- 보호된 테스트·CI 기준을 비교하는 로컬 Git 훅을 설치하고 GitHub Actions에 기준 브랜치 가드와 제품 테스트 워크플로를 추가했다. 임시 Git 저장소에서 정상 구현 커밋은 통과하고 보호 테스트 변경 커밋은 차단됐다. GitHub의 초기 기준 반영과 `main` 필수 검사 설정은 남아 있다.
- 현재 웹 프록시의 기록·닉네임 경로를 점검했다. 격리 PostGIS와 실제 웹 번들의 Chromium 검사에서 채집 합계와 닉네임 저장·새로고침이 통과했다. 마이 페이지 두 탭 수용 검사 실패는 기능 미구현으로 남아 있다. 서버 검사는 45개 통과했다. [마이 페이지 검증 기록](../work/bugmap-my-page-harness/implementation/CONTEXT.md)

## 2026-12-10 — 메인 지도와 발견 위치 아이콘 반영

- 메인 지도와 발견 등록의 구현 승인이 모두 `ready`인 것을 확인하고 웹·네이티브 코드에 반영했다. 메인 지도의 단일·묶음 마커, 현재 위치 표시, 두 화면의 GPS 버튼에 공통 원형 테두리를 적용했다. 발견 위치 선택 핀의 기존 원형 구조와 크기를 유지하고 중심과 바깥 띠를 BugMap 메인 연두색으로 변경했다. [지도 구현](../src/features/discovery-map/) · [발견 위치 선택](../src/features/records/LocationSelection.tsx)
- 타입 검사, 테스트 124개, Expo 웹 내보내기가 통과했다. `localhost:8081`에서 테스트 기록과 GPS 좌표로 개별·묶음 마커 선택, 현재 위치 표시, 발견 위치 설정과 핀의 색상을 확인했다. 네이티브 화면과 실제 기기 GPS는 미검증이다.

## 2026-12-10 — 메인 지도와 발견 등록의 위치 핀 통일

- 메인 지도 내 위치와 발견 등록의 위치 선택에 같은 연두색 중심, 흰 링, 어두운 외곽선과 반투명 연두색 바깥 원을 사용했다. [지도 구현](../src/features/discovery-map/) · [디자인 기준](../docs/DESIGN.md#메인-발견-지도)
- 로컬 웹에서 같은 테스트 GPS 좌표로 두 핀을 캡처해 비교하고 발견 위치 설정을 확인했다. 타입 검사와 구현 테스트 74개가 통과했다. 네이티브 실기기 화면은 미검증이다.

## 2026-12-10 — 지도 아이콘 변경을 main 기준으로 분리

- 지도 아이콘 커밋 `2b151f6`의 제품 변경을 `fix/map-location-markers`에 옮겼다. 메인 지도와 발견 등록은 동일한 연두색 위치 핀과 GPS 버튼을 공유한다. 지도 단일·묶음 기록의 기본 및 선택 상태도 일관되게 표시한다. [지도 구현](../src/features/discovery-map/) · [발견 등록](../src/features/records/entry/RecordEntryScreen.tsx)
- `main`의 기존 발견 위치 선택 화면에 변경을 적용했다. 타입 검사, 전체 테스트 109개, Expo 웹 내보내기가 통과했다. 네이티브 실기기 화면은 미검증이다.

## 2026-12-10 — 마이 페이지의 내 기록과 내 커뮤니티 글

- 내 기록·내 커뮤니티 글 탭을 연결했다. 로그인 계정의 자유글·분양글만 최신순으로 조회하고, 탭별 조회·스크롤 위치와 상세 복귀를 제공한다. [마이 페이지](../src/features/records/mine/MyRecordsScreen.tsx) · [조회 API](../server/src/community/)
- 타입·OpenAPI 검사, 구현 테스트 74개, 검토용 DB 준비 코드를 적용한 서버 테스트 46개와 Chromium 검사 5개가 통과했다. 보호 설정 검토 PR #6·#7 반영 후 PR #3 및 개발 웹에서 다시 확인한다. [검증 기록](../work/bugmap-my-page-harness/implementation/CONTEXT.md)

## 2026-12-10 — 커뮤니티 Figma 작업 로컬 인계

- 1~5단계 승인과 입력을 검사하고 v8의 Figma 노드 매핑 98개와 캡처를 복원했다. 프레젠테이션에서 390px 예약 상세 하단, 새 문의 및 뒤로 가기, 360px 작성 폼 양방향 스크롤을 확인했다. 6단계의 Figma lint 이슈 749건은 진행 중이다. [검수 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-10 — 커뮤니티 Figma 6단계 보정

- BugMapHarness Page 1에서 두 폭의 분양 목록 카드 6곳에 세로 Auto Layout을 적용하고 360px 작성 화면 커서를 기존 색상 토큰으로 맞췄다. 전후 Figma 캡처와 라이브 노드를 기록했다. Figma lint의 Auto Layout 730건과 이미지 출처 12건은 남아 있다. [Figma 검수 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-10 — 커뮤니티 사진 자산 디자인 시스템 등록

- 기존 Figma 사진 PNG 3장과 분양글 작성 슬롯용 중앙 크롭 1장을 출처와 해시를 포함해 등록했다. 5단계 디자인 시스템 재승인 대기 중이며 승인 후 6단계의 실제 Figma 이미지 바인딩을 재개한다. [자산 매니페스트](../work/bugmap-community-harness/05-design-system/assets-manifest.json) · [재승인과 재개 기록](../work/bugmap-community-harness/control/flow.md)

## 2026-12-10 — 커뮤니티 사진 자산 연결 검증

- 5단계 재승인을 확인하고 Figma 이미지 12곳을 승인 자산에 연결했다. 3곳의 작성용 썸네일 교체는 실제 Figma 캡처에서 사진 경계 안에만 반영됐고 이미지 출처 검사 오류는 0건이다. 자유게시판 검색창 2곳과 분양글 작성 버튼 컨테이너에도 Auto Layout을 적용했다. [Figma 검수 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-10 — 커뮤니티 Auto Layout 보정과 초안 상태별 검수

- Figma 대표 화면 여섯 곳의 Auto Layout 50개를 수정했고 전후 배치와 PNG를 확인했다. 초안 87개의 Figma 캡처를 승인 와이어프레임과 대조해 수정 항목을 상태별로 기록했다. Auto Layout 677건과 초안의 시각 수정은 남아 있다. [검수 결과](../work/bugmap-community-harness/06-figma/draft-visual-review.md)

## 2026-12-10 — 커뮤니티 초안 수정과 Auto Layout 추가 적용

- BugMapHarness Page 1의 초안 87개에 시각 검수 보정 사항을 적용했다. 대표 분양 필터·작성 화면 5개의 Auto Layout 52곳은 전후 캡처와 좌표가 동일하다. Auto Layout 625건과 일부 디자인 시스템 차이가 남아 있다. [최신 상태별 캡처](../work/bugmap-community-harness/06-figma/draft-repairs.md)

## 2026-12-10 — 분양 상세 대표 사진 자산 추가

- 라이브 Figma에서 사진 영역 11곳의 비율을 확인하고 상세용 PNG 2개를 5단계 자산으로 등록했다. 치수와 SHA-256을 검증했다. 이후 사진 연결과 6단계 잔여 작업은 5단계 재승인 후 재개한다. [자산 매니페스트](../work/bugmap-community-harness/05-design-system/assets-manifest.json)

## 2026-12-10 · BugMap 커뮤니티 Figma 사진·목록·필터 보정

- BugMapHarness의 승인 상세 사진 11곳, 목록 제목 18곳과 하단 메뉴 16곳을 편집했다. 분양 필터에 게시글 목록 배경을 배치했다. [작업 기록](../work/bugmap-community-harness/06-figma/change-log.md)
- 하네스 1~5단계가 통과했다. 6단계에는 Auto Layout 607건이 남고 이미지 출처 오류는 0건이다. [검사](../work/bugmap-community-harness/07-validation/figma-lint.json)

## 2026-12-10 · 분양글 작성 사진 첨부 디자인 정렬

- Cursor MCP 채널 `[redacted]`의 BugMapHarness Page 1에서 발견·채집 기록의 사진 첨부 인스턴스 `61:1360`을 사용했다. 반영 상태는 `initial` 390px, `edit` 390px, `photo-error` 390px이다. 분양글의 사진 1~5장 기준을 유지했다. [작업 기록](../work/bugmap-community-harness/06-figma/change-log.md)
- 실제 캡처와 라이브 노드로 시각 변경을 확인했다. 기기 앨범 및 촬영 동작은 미검증이다. 하네스 1~5단계는 통과했고 6단계는 Auto Layout 607건으로 진행 중이다. [검사](../work/bugmap-community-harness/07-validation/figma-lint.json)

## 2026-12-11 · 분양글 첨부 사진 삭제와 가로 목록

사진 오른쪽 위 X와 5장 가로 목록을 Figma 시안에 반영했다. 360px·390px 브라우저 미리보기에서 좌우 스크롤과 사진별 첨부 취소를 검증했다. Figma 프로토타입 재생은 미검증이다. [화면과 작업 기록](../work/bugmap-community-harness/06-figma/change-log.md#2026-12-11--사진-우측-상단-x와-가로-사진-목록)

## 2026-12-12 · 현재 Figma 커뮤니티 6단계 정적 재검수

BugMapHarness의 98개 매핑 상태와 추가 시안을 현재 파일에서 새로 캡처했다. 우선 보정 대상은 분양글 첨부 컴포넌트와 필드 레이블, 상세·댓글의 공통 위계다. 프로토타입 조작이나 디자인 수정 없이 결과를 기록했다. [시각 검수](../work/bugmap-community-harness/06-figma/critique.md)

## 2026-12-12 · 분양글 작성 사진 첨부와 인증 진입

분양글 작성 10개 Figma 시안에서 사진 첨부와 입력 라벨을 보정하고 정적 캡처를 확인했다. 로그인 후 작성 복귀 프레임은 보관했고 로그인 선행 범위를 커뮤니티 PRD에 반영했다. 하네스는 변경된 PRD 재승인부터 대기한다. [Figma 변경과 증빙](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-12 · 커뮤니티 상세·댓글 재개 준비

PRD 재승인을 확인하고 활성 97개 와이어프레임을 재생성했다. 로그인 후 분양글 작성 복귀는 현재 활성 목록에서 제외했다. 4단계 재승인 대기 상태이며, 현재 Figma의 분양 상세·댓글 원본을 읽기 전용으로 확인했다. [검수와 재개 조건](../work/bugmap-community-harness/control/flow.md)

## 2026-12-12 · 커뮤니티 디자인 시스템 재승인 준비

4단계 재승인을 확인했다. 분양글 작성 전에 로그인한다는 기준으로 인증 계약과 만료 안내를 맞추고 360px 캡처를 독립 검수했다. 5단계 디자인 시스템 재승인 후 상세·댓글 Figma 시안을 재개한다. [검수와 승인 조건](../work/bugmap-community-harness/control/flow.md)

## 2026-12-12 · 커뮤니티 분양 상세와 댓글 시안

분양 상세 9개와 자유글·댓글 9개를 Figma에서 보정했다. 360px 예약 상세와 댓글 입력을 포함해 정적 캡처를 검수했다. 활성 Figma 노드 매핑은 97개 상태로 갱신했다. [시안과 검수 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-12 · 신고 실패 화면 복구 시안

Figma 신고 실패 화면 334:3883에 제출 전 입력한 신고 내용을 표시했다. 오류 안내, 예시 내용, 재시도·닫기를 정적 캡처에서 확인했다. [변경 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-17 · 로그인 만료 안내 문구 일치

BugMapHarness의 360px·390px 만료 시안에 “계속하려면 다시 로그인해 주세요.”를 적용하고 정적 PNG를 검수했다. [변경 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-17 · 커뮤니티 첫 구현 인계 초안

첫 구현 범위를 로그인한 게시판 탐색과 상세·댓글 조회로 잡고 Figma 상태 40개를 연결했다. 작성·사진·문의·운영 후속 범위와 API·하네스 미해결 항목을 정리했다. [인계 초안](../work/bugmap-community-harness/08-handoff/implementation-notes.md)

## 2026-12-17 · 커뮤니티 정적 검증

Figma 6개 화면에 Auto Layout 12개를 적용해 다시 조회했고 전후 캡처의 일치를 확인했다. 요구사항 13개를 정적 시안과 대조하고 두 목록의 웹 비교를 실행했다. 6단계 Auto Layout 746건과 7단계 픽셀 비교 4건이 남아 있다. [검증 기록](../work/bugmap-community-harness/07-validation/report.md)

## 2026-12-17 · 커뮤니티 Auto Layout 기준과 승인 캡처 재비교

현재 Figma 검사 746건을 노드 성격에 따라 분류했다. 콘텐츠 배치 우선 후보 73개 중 64개가 첫 구현 시안이다. 같은 로컬 Chrome에서 승인 소스를 재생성해도 기존 승인 PNG 대비 픽셀 차이가 재현됐다. 승인 원본과 허용치는 보존했다. [검사 기준](../work/bugmap-community-harness/07-validation/auto-layout-criteria.md) · [정적 검증](../work/bugmap-community-harness/07-validation/report.md)

## 2026-12-17 · 커뮤니티 공식 레이아웃 검사와 기준 캡처 갱신

고정 뷰포트 97개와 벡터 전용 SVG 래퍼 197개를 공식 레이아웃 검사에서 구분하고 자유게시판 카드 정보 행 8개를 수정했다. Auto Layout 검사 444건이 남았다. 로컬에서 재생성한 기준 PNG로 웹 검사가 4건 통과했으며 5단계 재승인이 필요하다. [검증 기준과 인계 상태](../work/bugmap-community-harness/control/flow.md)

## 2026-12-17 · 자유글 상세 본문과 댓글 목록 Auto Layout

실제 Figma의 자유글 상세에서 본문과 댓글 목록을 세로 Auto Layout으로 수정했다. 원본 레이어와 44px 댓글 메뉴를 보존했고 정적 전후 PNG 차이는 0픽셀이었다. 공식 검사 잔여는 436건이며 첫 구현 시안에 265건, 콘텐츠 우선 검토 후보에 48건이 남았다. 6단계 진행 중이다. [변경 기록](../work/bugmap-community-harness/06-figma/change-log.md) · [분류와 잔여 검사](../work/bugmap-community-harness/07-validation/auto-layout-criteria.md)

## 2026-12-17 · 목록·필터의 첫 구현 후보 48개 판정 및 수정

48개 후보를 라이브 Figma에서 확인해 목록 본체 5개, 검색창 3개, 필터 열기 버튼 4개를 수정했다. 7개 정적 전체 화면의 전후 PNG가 일치했다. 6단계 공식 Auto Layout 검사는 424건이 남았다. [노드별 판정](../work/bugmap-community-harness/07-validation/first-implementation-layout-audit.csv) · [전후 캡처와 변경 기록](../work/bugmap-community-harness/06-figma/change-log.md)

## 2026-12-17 · 첫 구현 Figma 검사와 후속 범위

필터·자유글 상세 후보 9개를 판정해 5개를 실제 Figma에 반영했다. 전체 424건 중 242건은 검토한 예외, 177건은 후속 검사로 기록했다. 공식 Figma 위반은 0건이다. [판정표와 검사 결과](../work/bugmap-community-harness/07-validation/auto-layout-criteria.md)

## 2026-12-17 · 커뮤니티 정식 개발 인계서

7단계의 사람 검토와 승인을 확인하고 8단계 인계서와 검증 매니페스트를 생성했다. 첫 구현 시안 40개의 Figma 노드와 로컬 정적 캡처를 확인했다. 현재 8단계는 사람의 최종 승인 대기다. [정식 인계서](../work/bugmap-community-harness/08-handoff/HANDOFF.md)

## 2026-12-17 · 커뮤니티 개발 인계 승인 완료

정식 개발 인계서의 사람 승인을 확인했고 디자인 하네스 1~8단계가 모두 통과했다. 첫 구현 시안과 정적 검수 범위는 인계서에 기록했다. [정식 개발 인계서](../work/bugmap-community-harness/08-handoff/HANDOFF.md)

## 2026-12-18 — 디자인 하네스 연속 진행

- [공통 흐름](../docs/design-harness.md#승인-사이의-자동-진행)과 [CLI](../tools/design-harness/README.md#연속-진행)에 기본 레이아웃 분류, 대표 캡처 검수 후 상태 묶음, 정적·프로토타입 검증 분리, 진행 집계와 승인 사이의 연속 실행을 적용했다.
- 디자인 하네스 테스트 59개와 플러그인 번들 일치 검사를 통과했다. 기존 승인 이력이 있는 프로젝트 10개의 단계 결과가 이전과 같고, 재승인한 커뮤니티 작업 폴더도 8단계까지 통과했다.
- 실제 신규 Figma 파일 편집·프로토타입 재생은 수행하지 않았다. 다음 신규 디자인에서 대표 시안부터 실사용 흐름을 확인한다.

## 2026-12-18 — 개발용 웹 프록시 경로와 보호 규칙 분리

- [구현 하네스](../tools/implementation-harness/README.md#개발용-웹-프록시-경로-추가)에 기능 브랜치용 [경로 목록](../openapi/web-proxy.routes)을 추가했다. 기존 9개 항목을 옮기고 Metro와 기준 가드가 인증 계약과 경로 문법을 함께 검사하도록 했다. 기존 보안 규칙과 검증 파일 보호를 유지했다.
- 동일한 잠금 파일을 쓰는 커뮤니티 작업 폴더의 의존성으로 구현 테스트 79개 통과. 격리된 Git 저장소에서 커뮤니티 OpenAPI 조회 5개 추가가 스테이징·커밋 비교 검사를 모두 통과했다. 실제 Metro 미들웨어의 로컬 요청 전달과 헤더 제한도 검사했다.
- 관리자 검토 및 기준 반영 전이다. 반영 후 기능 브랜치에서 커뮤니티 조회 5개를 추가해야 한다. 원격 CI 및 제품 수용 검증은 수행하지 않았다.

## 2026-12-18 — 커뮤니티 첫 구현과 검증

- 기준 f8e8f11에서 승인된 조회 범위를 구현했다. [재개 기록](../work/bugmap-community-harness/implementation/CONTEXT.md)과 [구현 계획](../docs/superpowers/plans/2026-12-18-community-read.md)에 근거와 범위를 기록했다. 승인 파일 4개의 SHA-256은 변경 전후 일치했다.
- 독립 체크아웃 ad9bbcc에서 npm test 133개, 임시 PostGIS와 로컬 S3를 사용하는 서버 테스트 48개, 기존 마이페이지 브라우저 검사 4개, 커뮤니티 브라우저 검사 1개 및 타입·OpenAPI 일치 검사를 통과했다. iOS와 Android 내부 번들도 생성했다.
- 8b3e203에서 필터 포커스를 수정했다. 독립 체크아웃에서 타입과 커뮤니티 브라우저 검사를 다시 통과했다. 360px·390px에서 검색·필터·상세 복귀·탭 전환·마이 스크롤을 확인했고 추가 조회·댓글 실패 재시도와 세션 만료도 확인했다.
- 개발용 Metro의 허용 경로 변경은 review/community-web-proxy에서 별도 검토 대기 중이다. 실기기와 실제 소셜 로그인, 배포는 미검증이다.

## 2026-12-18 — 커뮤니티 조회 프록시 연결

- PR #10을 포함한 main 5c19596과 커뮤니티 조회 구현을 98abcf1에서 통합했다. 로컬 재승인 4개 파일의 SHA-256이 일치한다.
- [경로 목록](../openapi/web-proxy.routes)에 조회 GET 5개를 추가했다. [브라우저 검사](../server/test/community-read.browser.mjs)가 실제 Metro 프록시를 사용하도록 변경했다. 이전 Metro 직접 수정안은 필요 없다.
- npm test 138개, 커뮤니티 서버 2개, Chromium 360px·390px 검사 1개, 타입 및 OpenAPI 일치 검사를 통과했다. 로컬 Expo에서도 GET 5개 전달을 확인했다. [재개 기록](../work/bugmap-community-harness/implementation/CONTEXT.md)에 실기기·운영 환경 검증 범위를 남겼다.

## 2026-12-18 — 소프트웨어 팩토리 1단계

- [분류 규칙](../docs/software-factory.md), [factory-triage 스킬](../.agents/skills/factory-triage/SKILL.md), [로컬 CLI](../tools/software-factory/cli.mjs)를 추가했다. 기존 하네스와 보호 파일은 유지했다.
- 전용 테스트 6개 통과. 쓰기와 자식 프로세스 권한 없이 가상 이슈 4건의 분류를 확인했다. 스킬 메타데이터와 명시 호출 설정을 확인했다.
- 실제 GitHub 이슈 조회 및 분류 정확도 검증은 2단계에 남아 있다. 자동 수정과 GitHub 쓰기는 실행하지 않았다.

## 2026-12-18 — 팩토리 실행 조건

- [개발 절차](../docs/development-workflow.md)와 [팩토리 규칙](../docs/software-factory.md), 분류 스킬에 직접 해결을 기본으로 명시했다. 지정한 작업에만 팩토리를 호출하며 기존 승인·검증 절차를 유지한다. 스킬의 자동 호출 비활성화 설정을 확인했다.

## 2026-12-18 — 독립 이슈 접수

- [factory-intake](../.agents/skills/factory-intake/SKILL.md)와 [등록 데이터 준비 도구](../tools/software-factory/intake.mjs)를 추가했다. 등록만 요청한 경우 중복 확인과 등록 결과 안내로 종료한다.
- 접수 4개와 분류 6개 테스트 통과. 접수와 분류의 호출 설정을 확인했다. 실제 GitHub 등록과 새 세션의 자연어 호출은 미검증이다.

## 2026-12-18 — 복합 이슈 접수

- [접수 스킬](../.agents/skills/factory-intake/SKILL.md)에 독립적인 문제의 분리 기준을 추가했다. [로컬 도구](../tools/software-factory/intake.mjs)는 공통 재현 절차와 문제별 중복 확인 결과를 구분한다.
- 팩토리 테스트 14개 통과. [커뮤니티 예제](../tools/software-factory/examples/community-intake.json)로 초안 3건을 확인했다. 실제 등록이나 기존 이슈 변경은 수행하지 않았다.

## 2026-12-18 — 팩토리 3단계 승인 검사

- [factory-gate](../.agents/skills/factory-gate/SKILL.md)와 [읽기 전용 검사](../tools/software-factory/gate.mjs)를 추가했다. 기존 디자인 인계, 구현 승인, 보호 경로 검사를 재사용하고 팩토리 요청의 이슈 번호와 범위를 대조한다.
- 팩토리 및 기존 승인·가드 테스트 29개 통과. #12의 두 증상과 #13을 로컬 입력으로 확인해 각각 정보 보완, 명세, 승인 대기에서 중단했다. 성공 경로는 임시 프로젝트에서 검증했다. 실제 Figma 조회·승인, 제품 수정, GitHub 쓰기는 진행하지 않았다.

## 2026-12-18 — 팩토리 4단계 로컬 버그 재현 및 수정

- [재현](../.agents/skills/factory-repro/SKILL.md)과 [수정](../.agents/skills/factory-fix/SKILL.md) 스킬 및 [실행기](../tools/software-factory/repair.mjs)를 추가했다. 명시 요청과 기존 승인 검사를 거쳐 임시 복사본에서 동일 테스트가 실패 후 통과하면 한 파일의 수정 후보를 적용한다.
- 팩토리·구현 하네스 테스트 40개 통과. 임시 Git 저장소에서 프론트엔드와 서버 단일 로직, 오류·변경·기준 브랜치 차단을 검증했다. 실제 제품 이슈, 앱·DB·기기, 새 세션의 스킬 호출은 미검증이다. GitHub 작업은 수행하지 않았다.

## 2026-12-18 — 팩토리 5단계 리뷰와 GitHub 게시

- [리뷰 스킬](../.agents/skills/factory-review/SKILL.md)과 [게시 스킬](../.agents/skills/factory-publish/SKILL.md), [후보 검증](../tools/software-factory/review.mjs), [GitHub 연동](../tools/software-factory/github.mjs)을 추가했다. 기본은 로컬 미리보기이며 명시적 게시 시에만 Draft PR, 이슈 라벨과 댓글을 처리한다.
- 팩토리와 구현 하네스 45개 테스트 통과. 임시 Git 및 모의 API에서 후보 무결성, 리뷰·필수 검증 누락, 원격 변경 차단, 중복 방지 및 재개를 확인했다. 실제 GitHub 쓰기와 토큰 권한, 실제 독립 리뷰 세션은 검증하지 않았다.

## 2026-12-18 — 팩토리 6단계 지적 사항 5건 보완 및 재검증

- [승인 검사](../tools/software-factory/gate.mjs)의 화면 영향 판단을 보수적으로 변경하고 [재현 해시](../tools/software-factory/canonical.mjs)의 객체 키를 정렬했다. [검증 실행기](../tools/software-factory/attest.mjs)와 [서명 검사](../tools/software-factory/evidence.mjs)를 연결했다. GitHub 게시 시 PR 기준 SHA와 후속 쓰기 전후 원격 커밋을 재검사한다.
- 보호 경로 [package.json](../package.json)의 기존 두 테스트 명령에 팩토리를 포함했다. 기존 CI는 test:implementation을 호출한다. 병합 전에 별도 기준 변경 검토가 필요하다.
- 로컬 npm test 173개, npm run test:implementation 114개 각각 실패·건너뜀 0건. 타입 검사 및 git diff --check 통과. 임시 Git·테스트 키·모의 API로 접수부터 서명 검증과 중복 없는 게시까지 확인했다. [운영 설정](../docs/software-factory.md)은 실제 키와 수용·보안·기기 검증 실행기 등록이 필요하다. 실제 GitHub Actions·게시, 실기기, 운영 키는 미검증이다. 커밋·푸시·병합은 하지 않았다.

## 2026-12-18 — 팩토리 운영 환경 준비

- [운영 도구](../tools/software-factory/ops/setup.mjs)로 이 저장소의 Git 로컬 설정에 수용·보안·실기기 기록 검사 실행기를 설치했다. [환경별 키 준비와 운영 절차](../docs/software-factory-operations.md)를 추가했다. 실서비스 개인키는 만들지 않았다.
- 기본 테스트 175개, 로컬 서버 48개, PostGIS·Chromium 수용 검사 6개 통과. 운영 키 없이 일회용 키로 암호화·역할 분리를 검사했다. 실기기 기록이 없으면 차단됨을 확인했다.
- 현재 의존성 감사는 앱 high 2·critical 2, 서버 high 3·critical 1로 차단된다. 원격 main 공개 API는 protected=false였다. 공개키 등록, 게시 토큰 준비, 실제 기기 검증 및 원격 보호 정책 검토가 남아 있다. GitHub 변경·병합은 하지 않았다.

## 2026-12-18 팩토리 서명 키 관리

- 같은 Mac 계정에서 검증·리뷰 키를 각각 암호화해 관리하도록 변경했다. 운영 테스트 3개와 임시 환경의 OpenSSL 대화형 생성·재실행 검사를 통과했다. 기존 검증 공개키는 유지했고 리뷰 공개키 등록이 남았다.

## 2026-12-18 게시 토큰 연동

- 두 공개키 등록 확인. [키체인 연동](../tools/software-factory/ops/publisher-token.mjs)과 [운영 절차](../docs/software-factory-operations.md)를 갱신했다. 팩토리 테스트 39개 통과. GitHub 인증 계정 일치 및 BugMap 저장소·이슈·PR·main 조회 성공. 원격 쓰기 권한은 미검증이다.

## 2026-12-18 팩토리 병합 전 점검

- [운영 점검표](../docs/software-factory-operations.md) 기준으로 기본 테스트 최초 175/177, Chromium 단독 2/2 및 전체 재실행 177/177, 구현 테스트 118/118, 타입 검사 통과. 임시 인덱스에서 package.json만 보호 검사에 걸리고 나머지 42개 파일은 통과했다.
- 원격 main a23238c와 HEAD가 같고 팩토리 원격 브랜치·PR·후보 CI·승인은 없다. 검증 기준 변경 분리와 관리자 검토, PR 검증 필요. main 보호 미설정. 보안 감사는 앱 high 2·critical 2, 서버 high 3·critical 1로 차단된다. 원격 변경과 병합은 하지 않았다.

## 2026-12-18 앱·서버 의존성 보안 패치

- [앱](../package.json)과 [서버](../server/package.json)의 overrides 및 각 package-lock.json을 갱신했다. Hey API·Expo·CSS·Prisma의 하위 버전 제약을 조정했다. 상위 패키지 업데이트 시 glob, minimatch, css-what 등 버전 재정의 필요성을 재검토한다. 기존 팩토리 테스트 스크립트는 유지했다.
- 개발 의존성 포함 npm audit 앱 17→0, 서버 4→0. 임시 npm ci --ignore-scripts 및 npm ls 통과. 전체 175/177 후 재실행 177/177(기존 Chromium 테스트 2개), 구현 118/118, 로컬 DB·미디어 서버 48/48, 양쪽 타입·API 일치·Expo 지문·웹 및 Android 내보내기 통과. 보호 파일 4개는 분리 검토와 관리자 승인이 필요하다. 커밋·원격 변경 없음.

## 2026-12-18 보호 경로 분리

- chore/software-factory 작업 폴더의 42개 파일은 기준 가드를 통과한다. chore/verification-baseline 별도 워크트리에 의존성 파일 4개의 보안 변경만 스테이징하고 package.json의 테스트 명령 두 줄은 미스테이징으로 보존했다. 관리자 검토 전이며 두 브랜치 모두 미커밋이다.
- 기준 워크트리 앱·서버 감사 0건. 팩토리 단독 38/39(기본·CI 등록 검사 실패), 기준 변경을 포함한 임시 복사본 39/39. [테스트 연동 조건](../docs/software-factory.md) 참조.

## 2026-12-18 보안 기준 변경 사전 검토

- chore/verification-baseline의 스테이징된 4개 파일만 추출해 앱 17→0, 서버 4→0, npm ci 및 의존성 트리, 구현 79·서버 48·Chromium 4개, 타입·API·웹 내보내기 통과를 확인했다. 미스테이징 테스트 등록은 제외했다.
- [관리자 검토 절차](../tools/implementation-harness/README.md)에 따라 사람의 검토와 별도 기준 변경 커밋, PR 및 원격 CI가 남아 있다. 훅 우회·승인·원격 반영은 하지 않았다.

## 2026-12-18 보안 패치 PR 검증

- 검토 패치와 동일한 8afaa99를 chore/verification-baseline에 푸시하고 [PR #14](https://github.com/jungjeongml/BugMap/pull/14)를 열었다. [Product tests](https://github.com/jungjeongml/BugMap/actions/runs/50155475410) 통과. [보호 검사](https://github.com/jungjeongml/BugMap/actions/runs/50155475392)는 앱·서버의 package.json과 package-lock.json 4개로 실패했다. 관리자 검토 및 병합 대기. 팩토리 테스트 등록 두 줄은 로컬에 남겨뒀다.

## 2026-12-18 팩토리 구현 PR 준비

- [보안 패치 PR #14](https://github.com/jungjeongml/BugMap/pull/14) 병합 커밋 be446a4에 동기화했다. 팩토리 42개 파일은 보호 경로 검사 통과. 팩토리 단독 38/39로 기본·CI 테스트 등록 검사만 실패했다. 별도 기준 변경 두 줄을 포함한 임시 복사본은 39/39 통과했다. [운영 절차](../docs/software-factory-operations.md)에 따라 테스트 등록은 별도 검토한다.

## 2026-12-18 팩토리 이슈별 브랜치와 워크트리

- [start](../tools/software-factory/workspace.mjs)와 [재현 절차](../.agents/skills/factory-repro/SKILL.md)를 연결했다. 승인 검사 후 origin/main 기준으로 이슈별 작업 공간을 생성하고, 기존 변경·경로 충돌·잠금·기준 변경을 확인한다. 등록·분류·승인 검사만으로는 생성하지 않는다.
- [임시 Git 통합 검사](../tools/software-factory/test/workspace.test.mjs)에서 격리, 재사용, 충돌 차단, 재현·수정을 확인했다. 팩토리 44/44, 전체 182/182, 구현 123/123, 타입 및 보호 경로 검사 통과. GitHub 변경 없이 feat/factory-workspaces 작업 폴더에서 검증했다.

## 2026-12-18 팩토리 로컬 승인 원본 검증

- feat/factory-local-design에서 [원본 대조](../tools/software-factory/design-original.mjs)와 [승인 검사](../tools/software-factory/gate.mjs), [운영 절차](../docs/software-factory.md)를 갱신했다. 명시적으로 선택한 경우 같은 저장소의 고정된 원본과 작업본을 비교한다. 기존 디자인·구현 승인과 코드 보호 검사를 유지했다.
- 커뮤니티 원본을 로컬에 등록했다. 기준 e30c1e7에서 #13 승인과 보호 검사 통과, 승인 이력이 다른 작업본은 차단됐다. 임시 저장소에서 start 후 승인 복사 없는 재검사와 보호 변경 차단을 검증했다. 병렬 실행에서 브라우저 검사 1건 실패 후 전체 순차 실행 183/183 통과. 제품 변경과 게시 없음. 이슈 작업 재개 전 기준 브랜치 반영 및 최신 Figma 관찰이 필요하다.
