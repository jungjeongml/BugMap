# 커뮤니티 화면 구조 및 와이어프레임 검토

승인된 PRD와 리서치를 바탕으로 화면 9종, 화면 상태 97개를 구성했다. 정적 PNG 97장과 수정 가능한 SVG 97개는 같은 [와이어프레임 원본](wireframes.json)으로 생성했다.

[12월 10일 대표 화면 모아보기](overview.png) · [화면 목록](../03-structure/screens.csv) · [상태와 화면 경로](../03-structure/states.csv) · [이동 흐름](../03-structure/flows.mmd)

## 검토할 주요 화면

| 범위 | 화면 예시 | 확인할 흐름 |
|---|---|---|
| 게시판과 검색 | [자유게시판](captures/free-list/default.png) · [분양 게시판](captures/adoption-list/default.png) · [분양 필터](captures/adoption-list/filter-narrow.png) | 커뮤니티에 첫 진입하면 자유게시판을 연다. 상단 게시판 왕복에는 각각의 검색어·필터·스크롤을 저장한다. 다른 하단 탭에서 커뮤니티에 돌아오면 자유게시판 기본 목록을 연다. 상세에서 돌아갈 때는 출발 목록이나 마이페이지를 복원한다. |
| 목록 복구 | [검색 결과 없음](captures/free-list/search-empty.png) · [분양 검색 실패](captures/adoption-list/search-error.png) · [추가 조회 실패](captures/adoption-list/more-error.png) | 게시글 없음, 검색 결과 없음, 조회 실패를 구별한다. 실패 후 조회 조건과 기존 행을 유지한다. |
| 자유글과 댓글 | [댓글 입력](captures/free-detail/reply-input.png) · [댓글 오류](captures/free-detail/reply-error.png) · [자유글 작성 검증](captures/free-editor/required.png) | 제목과 본문 순서로 작성한다. 댓글 실패 후에는 내용을 유지한다. 댓글 행의 메뉴에서 역할에 맞는 동작을 열며, 본인 댓글만 수정·삭제할 수 있다. |
| 분양 상세와 권한 | [예약 중 타인 글](captures/adoption-detail/reserved.png) · [예약 중 내 글](captures/adoption-detail/author-reserved.png) · [완료 글](captures/adoption-detail/complete.png) | 분양 중·예약 중 타인 글은 문의할 수 있다. 내 글에는 수정·삭제와 다음 상태 변경을 제공한다. 변경 확인·진행·실패·성공 배치는 두 전이에 공통이다. 분양 중에서 예약 중으로 전환할 땐 확인 동작에 ‘예약 중으로 변경’을 표시하며, 실패하면 분양 중을 유지한다. 성공하면 ‘예약 중’을 표시하고 다음 변경은 분양 완료다. 예약 중에서 분양 완료로 전환하는 경우에는 기존 방을 제외한 새 문의가 제한된다는 안내를 사용한다. |
| 문의 시작과 복귀 | [새 문의](captures/chat-entry/new.png) · [삭제 글의 기존 문의](captures/chat-entry/existing-deleted.png) · [연결 실패](captures/chat-entry/error.png) | 글별 기존 문의가 있으면 해당 대화를 직접 열고 없으면 새 1:1 채팅을 연다. 완료·삭제 후에는 채팅 탭에서 기존 방을 연다. 뒤로 가기는 분양 상세 또는 채팅 목록으로 돌아간다. |
| 분양 작성 | [사진 5장](captures/adoption-editor/photos-maximum.png) · [사진 실패](captures/adoption-editor/photo-error.png) · [가격 오류](captures/adoption-editor/price-error.png) · [키보드](captures/adoption-editor/keyboard.png) | 사진 1~5장, 무료 0원·유료 양수 가격, 재시도 시 첨부·입력 유지와 저장 후 상세 이동을 검토한다. 좁은 화면 키보드 예시는 제목·사진 뒤로 스크롤해 곤충명, 지역, 유료 가격, 설명에 접근한 상태다. 설명에 초점이 있어도 저장은 키보드 위에 있다. |
| 관리와 인증 | [신고 실패](captures/moderation/report-error.png) · [만료](captures/auth-return/expired.png) · [댓글 입력 복원](captures/auth-return/restored-reply.png) | 타인 글 신고·작성자 차단과 본인 글의 수정·삭제를 구별한다. 분양글 작성·수정은 로그인한 상태에서 시작한다. 같은 계정으로 재로그인하면 자유글과 댓글의 입력을 복원하거나 문의 직전 상세로 돌아간다. 사용자가 저장·댓글 등록·문의를 다시 선택한다. |

## 2026-12-12 · COM-13 변경 검수

- 분양 목록의 글쓰기와 상세의 작성자 수정에 로그인 확인을 연결했다. 작성·수정 중 세션이 만료되면 만료 안내에서 재로그인하고 출발 목록이나 상세로 돌아가는 흐름으로 정리했다. 자유글·댓글의 같은 계정 입력 복원과 분양 문의의 수동 재시도 경로를 유지했다.
- [로그인 필요](captures/auth-return/required.png), [만료](captures/auth-return/expired.png), [취소 뒤 만료 상태](captures/auth-return/cancelled.png), [댓글 입력 복원](captures/auth-return/restored-reply.png), [문의 상세 복귀](captures/auth-return/restored-chat.png), [분양글 작성](captures/adoption-editor/initial.png), [분양글 수정](captures/adoption-editor/edit.png)을 직접 열었다. 만료 화면의 안내와 재로그인 버튼이 겹치지 않고, 댓글 복구 안내·입력·등록 버튼이 360×800 시안의 키보드 위에 보인다. 분양글 수정 캡처는 기존 게시글의 값을 표시한다.
- 공식 하네스의 `wireframe --force`를 macOS Chrome에서 다시 실행했다. 구조 CSV, JSON, SVG, PNG의 97개 상태 키가 정확히 일치했다. PNG 치수와 버튼의 44×44px 기준을 확인했다. 현재 SVG 96개는 이전 해시와 일치했고 만료 문구가 변경된 SVG 1개는 달랐다. PNG 97장은 재생성으로 이전 해시와 달라졌다. 만료 화면의 이전·현재 PNG에서 글꼴 렌더링 차이를 확인했다. [현재 생성 기록](wireframes-report.json)
- `auth-return/restored-editor`는 상태 CSV, 흐름, 원본 JSON, 현재 생성 기록의 집계에서 제외했다. [이전 PNG](captures/auth-return/restored-editor.png)와 [이전 SVG](auth-return/restored-editor.svg)는 과거 Figma 검토 링크와 대조할 수 있도록 기존 경로에 남겨 두었다.

## 2026-12-10 · 이전 검수 기록

- 390×844 기본 화면의 목록·상세·입력 구조를 캡처에서 확인했다. 360×800에서는 두 게시판 목록, 분양 필터, 예약 중 상세, 작성·댓글 키보드와 댓글 복구를 확인했다.
- 9개 캡처 묶음을 화면으로 열어 선택 상태, 가독성, 글과 댓글의 구분, 하단 버튼 및 안전 영역을 검토했다. 분양 필터가 열린 동안 하단 탭을 가리고 닫기 조작을 추가했다. 재로그인 후 댓글 복구 문구를 입력 위에 배치했다. 댓글 입력 중에는 본문의 스크롤 영역과 입력 경계를 분리했다. 삭제 실패 확인에는 삭제 대상 본문과 같은 대상을 재시도하는 동작을 함께 표시했다.
- 98개 상태 키와 원본 JSON, SVG·PNG의 1:1 대응을 확인했다. 모든 버튼은 하네스 원본에서 44×44px 이상이다. 캡처용 글꼴 기준 텍스트 폭을 점검해 수평 잘림 후보가 없는지 확인했다.
- 표준 Chromium의 데이터 URL 접근이 환경 정책에서 차단되어, 임시 하네스에서 원본 SVG를 수정 없이 로컬 HTTP로 제공해 동일한 Chromium 화면 크기와 캡처 절차를 사용했다. 당시 저장소의 하네스 소스는 그대로 사용했다.

## 검증 범위

검색·스크롤 복원, 업로드·로그인·문의 방 생성은 구조와 상태 전이로 검토했다. 실제 앱 조작과 백엔드 결과 확인은 후속 단계에 남아 있다. 360×800과 키보드 배치는 정적 시안에서 확인했으며 대표 360px 화면은 별도 Chromium 세션에서 SVG 글자 크기를 기본 14px에서 17.5px로 올려 텍스트 경계를 점검했다. 커뮤니티와 마이페이지 하단 탭에는 짧은 다른 탭보다 넓은 폭을 배정했다. 더 큰 글자 크기에서는 긴 탭 레이블의 두 줄 배치 또는 유연한 폭을 검토한다. OS 글자 확대·재배치, 기본 포커스 순서와 실제 키보드 동작은 후속 기기·프로토타입 확인 항목이다. 신고 사유와 차단 이후 콘텐츠·대화 정책은 별도의 제품 결정으로 남겼다.
