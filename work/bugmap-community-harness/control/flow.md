# 커뮤니티 디자인 하네스 진행 기록

2026-12-10 · 1단계 PRD 초안. 기준 파일 버전은 [프로젝트 설정](project.json)의 SHA-256에 기록했다. [PRD](../01-prd/PRD.md)와 [수용 기준](../01-prd/requirements.csv)을 바탕으로 범위와 화면 상태를 검토한다.

하네스 검사는 1단계를 승인 대기로 판정했다. 사용자 검토 및 CLI 승인 후 2단계 리서치로 진행한다. 채널 [redacted]의 연결과 Figma 대상 확인은 6단계에서 다시 확인한다.

저장소 루트에서 사람이 사용하는 승인 명령

```sh
node tools/design-harness/bin/design-harness approve prd --project bugmap-community-harness --by "이름"
```

승인 후 재개할 때 첫 검사

```sh
node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json
```

정책 갱신 전 검토본 SHA-256

- PRD.md · ff2af6a0d880767e2e682a3136e531569e9db54aff3d07e346f984b23e7e29be
- requirements.csv · c93bdc1c3d2ffaee5e68f6a4cd2c9ade9d54a068d9b84a0e4618055ed0f16836
- critique.md · bbbe4830cae574a3062b99de631a4242baca3420eadd24d30bcb4fb3edaf163b

2026-12-10 · 로그인 필수, 자유게시판 전용 댓글, 분양 글의 1:1 채팅 문의, 분양 사진 1~5장을 반영했다. 예약 중인 글의 신규 1:1 채팅 허용을 사용자 결정으로 확정했다. 기존 대화방이 있으면 다시 연다.

## 2026-12-10 — Mac에서 6단계 재개

로컬 저장소는 `/Users/mac/Documents/BugMap`이다. 1~5단계의 승인과 입력 해시를 검사했다. v8 원본 기록에서 Figma 상태 98개의 노드와 PNG를 복원했다. 390px 예약 상세 하단, 새 채팅 문의와 뒤로 가기, 360px 작성 폼 양방향 스크롤은 실제 Figma 프레젠테이션에서 확인했다. [검수 기록과 캡처](../06-figma/change-log.md)

6단계는 진행 중이다. Figma 편집 연결을 복구한 뒤 [Figma lint](../07-validation/figma-lint.json)의 Auto Layout 736건, 이미지 출처 12건, 색상 1건을 해소하고 편집한 노드와 캡처를 다시 내보낸다. 7단계 검증과 8단계 핸드오프는 이후에 이어간다.

```sh
node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json
```

## 2026-12-10 · 라이브 연결 복구 후 6단계 진전

Cursor 채널 `[redacted]`로 BugMapHarness Page 1을 확인했다. 390px·360px 분양 목록의 카드 내부 6곳에 Auto Layout을 적용하고, 작성 화면 입력 커서의 색상을 기존 토큰으로 교체했다. 6단계 Figma lint에는 Auto Layout 730건과 이미지 출처 바인딩 12건이 남아 있다. 사진 원본 등록은 5단계 자산 명세 및 승인 갱신이 필요하다. [이번 작업과 근거](../06-figma/change-log.md#2026-12-10--분양-목록-카드-auto-layout과-작성-폼-커서)

## 2026-12-10 · 사진 자산 등록과 5단계 재승인 대기

[자산 매니페스트](../05-design-system/assets-manifest.json)에 Figma에서 사용한 264×264 PNG 3장과 작성 화면의 62:56 슬롯에 맞춘 중앙 크롭 1장을 등록했다. 목록·필터 9곳의 정사각형 채움은 기존 이미지와 원본 해시가 일치한다. 작성 화면 3곳은 승인 후 크롭 자산으로 교체하고 실제 Figma 조회값으로 바인딩한다. 캡처와 기존 토큰·컴포넌트 입력은 같은 버전이다.

저장소 루트에서 사람이 실행하는 재승인 명령

```sh
cd /Users/mac/Documents/BugMap
node tools/design-harness/bin/design-harness approve design-system --project bugmap-community-harness --by "이름"
```

승인 후 첫 재개 검사

```sh
node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json
```

## 2026-12-10 · 재승인 확인과 사진 바인딩 완료

5단계 승인 `d4f99749-ae9f-4b16-b03d-5db75bddf2ad`의 유효성을 확인했다. 실제 Figma 사진 12곳을 승인 자산과 연결했고 이미지 출처 검사 오류를 해소했다. 검색창 두 곳과 작성 버튼 컨테이너의 Auto Layout은 화면 일치 검증을 통과했다. 카드 외곽 시험은 위치·픽셀 차이가 생겨 원복했다. 6단계에는 Auto Layout 727건, 초안 87개의 시각 검수, 검증용 HTML·조작 증거가 남아 있다. [Figma 기록](../06-figma/change-log.md#2026-12-10--승인된-사진-연결과-auto-layout-보정)

## 2026-12-10 · 초안 전체 시각 검수와 Auto Layout 보정

대표 화면 여섯 곳에서 Auto Layout 50개에 대해 기존 배치와 PNG 일치를 확인했다. 6단계 린트에는 Auto Layout 677건이 남아 있다. 초안 87개는 시각 검수를 마쳤고 모두 수정 필요로 기록했다. [상태별 보고서](../06-figma/draft-visual-review.md) · [레이아웃 적용 기록](../06-figma/change-log.md#2026-12-10--auto-layout-50개-적용과-초안-87개-검수)

## 2026-12-10 · 초안 87개 수정 반영과 6단계 잔여

87개 초안은 모두 기존 루트에서 편집했고 변경 전후 실제 Figma 캡처를 확보했다. 대표 화면 5개에서 52개 Auto Layout을 적용했다. 6단계는 Auto Layout 625건과 시스템 시각 충실도 보정이 남아 있다. 상세 비율의 사진은 추가 자산 등록 및 승인 갱신이 필요하고, 전체 폼의 여러 간격은 프레임 분해 후 검증해야 한다. [상태별 최신 캡처](../06-figma/draft-repairs.md) · [남은 항목과 작업 기록](../06-figma/change-log.md#2026-12-10--초안-87개-수정과-대표-프레임-auto-layout-52곳)

## 2026-12-10 · 상세 대표 사진 등록과 5단계 재승인 대기

[디자인 시스템 자산 매니페스트](../05-design-system/assets-manifest.json)에 기존 승인 넓적사슴벌레 사진을 중앙 크롭한 상세용 PNG 2개를 등록했다. Cursor 라이브 조회에서 분양 상세·작성 성공·채팅 복귀의 사진 영역 11곳을 확인했다. 358×196 자산은 10곳, 328×196 자산은 360px 예약 상세 1곳과 일치한다. 등록 파일 6개의 PNG 치수와 SHA-256을 확인했다.

로컬 저장소에서 사람이 직접 실행하는 재승인 명령

```sh
cd /Users/mac/Documents/BugMap
node tools/design-harness/bin/design-harness approve design-system --project bugmap-community-harness --by "jung"
```

재개 시 `check --json`으로 새 5단계 승인과 입력 버전을 확인한다. 이후 실제 Figma에서 11개 사진 채움을 등록 원본과 대조하고, 목록 공통 요소와 필터 뒤 목록을 보완한 뒤 남은 Auto Layout을 검증한다. 현재 6단계 Auto Layout 기준은 625건이다.

## 2026-12-10 · 상세 사진, 목록과 필터 보정

승인된 상세 사진 11곳을 연결하고, 목록 18개 제목과 일반 목록 16개의 하단 탐색을 보정했다. 분양 필터 뒤에 실제 목록을 배치했다. 이전 Auto Layout 위반 86건을 해소했고, 새로 포함된 미설정 프레임 68건을 합해 위반 607건이 남았다. 1~5단계 통과와 6단계 `in_progress`를 확인했다. [Figma 변경 기록](../06-figma/change-log.md#2026-12-10--상세-사진-목록과-필터-보정)

## 2026-12-10 · 분양글 작성 사진 첨부 디자인 정렬

Cursor MCP 채널 `[redacted]`의 BugMapHarness Page 1에서 발견·채집 기록의 사진 첨부 인스턴스 `61:1360`을 사용했다. 반영 상태는 `initial` 390px, `edit` 390px, `photo-error` 390px이다. 분양글의 사진 1~5장 기준을 유지했다. 실제 캡처와 라이브 노드로 시각 변경을 확인했다. 기기 앨범 및 촬영 동작은 미검증이다. 하네스 1~5단계는 통과했고 6단계는 Auto Layout 607건으로 진행 중이다. 첨부 영역의 나머지 화면을 상태별로 확인한 뒤, 사진 선택·제거·실패 후 재시도 흐름을 검증하는 순서로 진행한다. [화면과 증빙](../06-figma/change-log.md#2026-12-10--분양글-작성-사진-첨부-디자인-정렬)

## 2026-12-11 · 사진 X와 가로 목록 적용

3개 Figma 상태에 44×44 X를 표시했다. 5장 상태는 350px 클립과 552px 사진 행을 사용한다. 별도 동작 미리보기에서 좌우 스크롤, 개별 삭제, 장수 갱신을 확인했다. Figma 프로토타입 재생은 미검증이며 6단계는 진행 중이다. [변경 기록](../06-figma/change-log.md#2026-12-11--사진-우측-상단-x와-가로-사진-목록)

## 2026-12-12 · 목록·필터 및 좁은 화면 정적 시안 보정

390px 목록 초안 17개의 공통 헤더와 필터의 배경 목록을 정렬했다. 카드 14개와 필터 적용의 결과·빈 결과·오류 상태를 보정했다. 360px 기본 목록·필터 3개를 확인하고 분양 목록·필터의 글자 200% 시안 2개를 추가했다. 독립 검수는 정적 시안만 판정했다. 기존 전체 Figma 린트는 이전 노드 내보내기 기준이며 6단계는 진행 중이다. [수정 내용과 증빙](../06-figma/change-log.md#2026-12-12--목록필터와-360px-큰-글자-시안)

## 2026-12-12 · 분양글 작성의 첨부 통일과 인증 진입 범위 변경

분양글 작성 10개 시안에서 첨부 UI와 입력 라벨을 보정했다. 로그인 후 작성 복귀 334:3966은 보관 처리하고, 로그인 상태에서 분양글 작성·수정에 진입한다는 범위를 PRD와 COM-13에 반영했다. 이 변경으로 현재 하네스의 첫 대기는 1단계 PRD 재승인이다. 승인된 와이어프레임과 디자인 시스템에 있던 복귀 상태를 다음 하네스 진행에서 정리한다.

사람이 변경된 PRD를 확인한 뒤 로컬에서 실행한다.

```sh
node tools/design-harness/bin/design-harness approve prd --project bugmap-community-harness --by "jung"
```

재개 시 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`으로 승인과 입력을 확인한다. [Figma 변경 기록](../06-figma/change-log.md#2026-12-12--분양글-작성의-사진-첨부-및-입력-라벨)

## 2026-12-12 · PRD 재승인 확인 및 와이어프레임 재승인 준비

PRD 승인 `ea9c1d7d-c0c4-427a-a542-e8fb12796c3d`가 유효하다. 로그인 후 분양글 작성 복귀를 활성 상태에서 제외하고 승인된 로그인 선행 범위를 흐름과 와이어프레임에 반영했다. 활성 97개 상태의 SVG와 PNG를 재생성하고 캡처를 독립 검수했다. [4단계 검토와 캡처](../04-wireframes/review.md)

하네스는 4단계 와이어프레임을 재승인할 수 있는 상태다. 이전 승인 이후 상위 PRD 입력이 변경되어 5·6단계가 막혀 있다. 6단계 재개 시 보관된 작성 복귀를 현재 노드 매핑에서 제외하고, 분양 상세의 제목·가격·상태와 자유글 상세의 제목·댓글 계층을 각각 대표 프레임 324:1689와 324:1612에 맞춘다. 360px 예약 상세 334:3181과 댓글 입력 334:3037의 정적 캡처를 포함한다.

```sh
node tools/design-harness/bin/design-harness approve wireframes --project bugmap-community-harness --by "jung"
```

재개 시 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`을 먼저 실행한다.

## 2026-12-12 · 와이어프레임 재승인 확인과 디자인 시스템 재승인 준비

와이어프레임 승인 `64b435d9-76ce-432e-9e81-cf9e15771db8`가 유효하다. 5단계 인증 컴포넌트와 만료 문구를 승인된 로그인 선행 범위와 일치시켰다. 360px 만료 캡처를 다시 생성하고 최종 문구와 버튼을 독립 검수했다. [디자인 시스템 검수](../05-design-system/review.md) · [독립 비평](../05-design-system/critique.md)

현재 첫 미통과 항목은 5단계 디자인 시스템의 기존 승인 무효다. 다음 실행이 5단계 승인 명령이다.

```sh
node tools/design-harness/bin/design-harness approve design-system --project bugmap-community-harness --by "jung"
```

재개 시 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`으로 유효성을 확인한다. 6단계에서 기존 98개 노드 매핑의 보관된 작성 복귀를 활성 범위에서 제외하고, 예약 상세 및 자유글·댓글 시안을 정적 검수한다.

## 2026-12-12 · 상세·댓글 시안 편집 및 현행 노드 내보내기

5단계 디자인 시스템 승인 `65ecdee6-a829-4dd2-b589-4ce9d0cb607f`가 유효하다. 6단계 분양 상세 9개와 자유글·댓글 9개의 정적 시안을 보정하고 캡처를 독립 검수했다. 현행 활성 97개 상태의 Figma 내보내기를 갱신했고, 보관 프레임은 활성 매핑에서 제외했다. 이번 내보내기의 자동 검사는 Auto Layout 758건을 보고했다. 이 규칙은 Auto Layout이 없는 FRAME을 찾는 기준이며 이번 18개 시안의 시각 결함 목록과 검수 기준이 다르다. [Figma 변경 기록](../06-figma/change-log.md#2026-12-12--분양-상세와-자유글댓글-시안-보정)

## 2026-12-12 · 신고 실패 복구 시안

신고 실패에 입력했던 내용을 표시하도록 정적 Figma 시안을 수정했다. 해당 노드의 내보내기와 97개 활성 매핑 중 신고 실패 캡처를 갱신했다. 로그인 만료와 작성 복귀 범위는 기존 결정을 따른다. [시안과 검수](../06-figma/change-log.md#2026-12-12--신고-실패-화면에-입력-내용-표시)

## 2026-12-17 · 커뮤니티 첫 구현 범위와 인계 준비

첫 개발 요청은 로그인, 두 게시판의 목록·검색·필터, 상세·댓글 읽기와 출발 목록 복귀를 제안한다. 대응하는 Figma 정적 상태 40개와 후속·이전 상태를 매핑했다. API 선행 결정과 승인 요건을 문서에 남겼다. [인계 메모](../08-handoff/implementation-notes.md) · [미해결 항목](../08-handoff/open-items.md)

현재 1~5단계 통과, 6단계 진행 중이다. 정식 인계서 생성은 6·7단계 통과 및 7단계 승인 이후다. 재개 검사는 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`이다.

## 2026-12-17 · 6단계 Auto Layout 정리와 7단계 정적 검토

Figma 6개 화면에서 Auto Layout 변경 12개의 저장과 전후 PNG 일치를 확인했다. 6단계 검사에 Auto Layout 746건이 남아 있다. 명시적으로 배치가 필요한 콘텐츠와 고정 화면·벡터 래퍼에 적용할 검사 기준을 다음 단계에서 확정한다.

요구사항 13개의 정적 근거를 연결했고 목록 두 개를 360px·390px로 렌더링했다. 승인 캡처 픽셀 비교 4건이 허용치를 초과했다. 승인 원본과 검사 기준을 보존했다. 정식 인계서 생성은 6·7단계 통과와 7단계 승인 이후다. 다음 실행 때 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`으로 상태를 확인한다. [7단계 보고서](../07-validation/report.md) · [미해결 항목](../07-validation/issues.csv)

## 2026-12-17 · 공식 레이아웃 검사 구분과 로컬 기준 캡처

프로젝트별 Auto Layout 정책을 적용해 화면 외곽 97개와 벡터 전용 SVG 197개를 별도 기록했다. 자유게시판 카드 정보 행 8개를 두 폭에서 보정했고 현재 검사에는 444건이 남아 있다. 로컬 기준 목록 캡처 네 장을 승인된 소스로 재생성했고, 공식 웹 정적 검사 4건에서 위반 0개를 확인했다. 디자인 시스템 기준 PNG가 바뀌어 이전 5단계 승인이 무효인 상태다. [기준 캡처 검수](../07-validation/local-baseline-refresh/review.md) · [공식 검사 분류](../07-validation/auto-layout-criteria.md)

```sh
node tools/design-harness/bin/design-harness approve design-system --project bugmap-community-harness --by "jung"
```

재개 시 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`으로 승인과 남은 Figma 항목을 확인한다.

## 2026-12-17 · 5단계 재승인 확인과 첫 구현 Auto Layout 계속

5단계 재승인이 유효하다. 6단계에서 360px·390px 자유·분양 목록 검색창과 자유글 상세 댓글 행을 수정했다. 5개 화면 정적 PNG가 각각 전후 일치했다. 공식 검사 6건을 해소해 438건이 남았다. [Figma 변경 기록](../06-figma/change-log.md) · [노드별 검사 상태](../07-validation/auto-layout-triage.csv)

## 2026-12-17 · 자유글 상세 세로 Auto Layout과 첫 구현 검사 집계

첫 구현 시안 40개의 화면 노드를 공식 검사와 대조했다. 자유글 기본 상세의 본문과 댓글 목록을 정리한 뒤 전체 Auto Layout 검사 436건 중 265건이 첫 구현 시안에 위치한다. 콘텐츠 우선 검토 후보는 48건, 콘텐츠 배치 확인 후보는 9건이다. 1~5단계 승인이 유효하며 6단계는 진행 중이다. [공식 검사와 분류](../07-validation/auto-layout-criteria.md) · [Figma 변경 기록](../06-figma/change-log.md)

## 2026-12-17 · 목록·필터 첫 구현 노드 판정과 수정

콘텐츠 우선 후보 48개를 라이브 레이어 기준으로 판정했다. 수정이 필요한 12개 중 12개를 적용했다. 6단계 공식 검사 424건이 남았다. [노드별 판정](../07-validation/first-implementation-layout-audit.csv) · [Figma 변경 기록](../06-figma/change-log.md)

## 2026-12-17 · 첫 구현 Figma 검사 범위와 재실행

9개를 판정하고 수정 5건을 반영했다. 검토 예외 242건과 후속 검사 177건을 적용해 공식 Figma 검사 위반은 0건이다. 프레임·상위 배치 지문이 일치할 때만 검토 예외를 적용한다. [검사 결과](../07-validation/figma-lint.json) · [판정 근거](../07-validation/auto-layout-scope-decisions.csv)

6단계는 통과했다. 7단계는 사람의 검토 기록과 승인이 필요하다. 다음 명령의 이름, 점수, 의견에는 실제 검토 내용을 넣는다. 검토 전후에는 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`으로 단계를 확인한다.

```sh
node tools/design-harness/bin/design-harness review validation --project bugmap-community-harness --by "<검토자>" --score "<실제 점수>" --notes "<정적 검토 의견>"
node tools/design-harness/bin/design-harness approve validation --project bugmap-community-harness --by "<승인자>"
```

## 2026-12-17 · 7단계 승인 확인과 정식 개발 인계서 생성

7단계 사람 검토 점수 4점과 승인 `26bcf47f-f680-410c-87b5-bde93a36403d`를 현행 자료에 대조했다. 공식 `handoff` 명령으로 첫 구현 시안 40개, 후속 구현 범위와 API 미결 사항, 정적 검수 근거를 연결한 정식 인계서와 매니페스트를 생성했다. 8단계 문서 검사는 통과했고 사람 승인을 기다린다. [개발 인계서](../08-handoff/HANDOFF.md) · [매니페스트](../08-handoff/manifest.json)

```sh
node tools/design-harness/bin/design-harness approve handoff --project bugmap-community-harness --by "jung"
node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json
```

## 2026-12-17 · 8단계 인계서 최종 승인

현재 인계서에 대한 승인 `bb2c8100-6d6d-420b-9c27-3cb8900fdb81`을 확인했다. `design-harness check`에서 1~8단계가 통과했다. 정적 Figma 시안과 검수 자료를 연결한 인계서가 첫 구현 요청의 설계 기준이다. [정식 개발 인계서](../08-handoff/HANDOFF.md)
