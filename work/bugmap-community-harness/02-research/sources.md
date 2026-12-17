# 참고 자료와 수집 근거

2026-12-10에 시각 자료를 열어 비교했다. [승인 PRD](../01-prd/PRD.md)와 [수용 기준](../01-prd/requirements.csv)에 맞춰, 자유글·댓글의 글 읽기 밀도, 분양 검색·상태·문의의 위치, 목록 복구와 작성 오류를 확인했다.

## 저장된 캡처 재사용

| 자료 | 원본 수집 일시 및 크기 | 시각 자료와 선택 이유 |
|---|---|---|
| Apple HIG Sheets | 2026-11-19 16:01 UTC · 1280×1060 | 목록 맥락에서 필터를 열고 닫는 조작의 범위. [공식 문서](https://developer.apple.com/design/human-interface-guidelines/sheets) · [캡처](captures/apple-hig-sheets.png) · [원본 기록](../../bugmap-nearby-discoveries-harness/02-research/captures.json) |
| iNaturalist Evidence | 2026-11-19 18:02 UTC · 390×844 | 첨부 요소와 이미 추가한 사진의 구분. [공식 이미지 출처](https://s3.amazonaws.com/cdn.freshdesk.com/data/helpdesk/attachments/production/151100266970/original/GTIlaw7hO9EWmh83Kxy1OoqAj5l4m7SnEw.jpeg?1725892852=) · [캡처](captures/inaturalist-evidence.png) · [원본 기록](../../bugmap-record-entry-harness/02-research/captures.json) |

위 두 PNG의 바이트, 원본/최종 URL 및 viewport는 기존 수집 기록과 동일하다. [수집 기록](captures.json)의 재사용 목록에 원본 수집 일시와 해시를 보존했다. 이번 작업에서 원격 페이지를 다시 촬영한 결과로 해석하면 안 된다. 일반 Chromium 실행은 샌드박스 초기화 오류로 종료되었고, 별도 임시 프로필로 초기화한 Chromium에서도 GitHub HTTPS 탐색은 인증서 검증에서 멈췄다. 후보 당근·Petfinder·iNaturalist 공개 웹은 Cloud 네트워크에서 403으로 접근할 수 없었다.

## 게시자 제공 시각 자료

모두 2026-12-10에 조회했다. 원본 커밋의 공개 이미지 자료를 참고용으로 보관했으며, 이미지 내 합성 프레임과 홍보 문구를 앱 동작의 증거로 사용하지 않았다.

| 자료 | 원본과 로컬 참조 | 선택 이유 |
|---|---|---|
| Thunder 목록 · 1080×1920 | [원본](https://github.com/thunder-app/thunder/blob/f5d9a1a5dddec26cdf98ab7fa2b6fd5c8a60c9db/fastlane/metadata/android/en-US/images/phoneScreenshots/6_en-US.png) · [이미지](evidence/thunder-feed.png) | 커뮤니티 목록에서 제목, 보조 정보, 댓글 수가 차지하는 위계와 밀도. |
| Thunder 댓글 · 1080×1920 | [원본](https://github.com/thunder-app/thunder/blob/f5d9a1a5dddec26cdf98ab7fa2b6fd5c8a60c9db/fastlane/metadata/android/en-US/images/phoneScreenshots/2_en-US.png) · [이미지](evidence/thunder-thread.png) | 본문에서 댓글로 넘어갈 때 글 맥락을 보존하는 배치. |
| Pets Adoption App 공개 디자인 · 1600×1200 | [원본](https://github.com/ayoubbahmad/Pets-Adoption-App/blob/cc3c127cf51be4985c23fd5fcfadb67e1ce0242e/pet_adoption.webp) · [이미지](evidence/pet-adoption-demo.webp) | 사진·대략적인 지역 비교와 상세의 주요 행동 위치. |
| PetAd 검증 이미지 · 472×1199 및 446×1224 | [상태 필터 원본](https://github.com/amina69/PetAd-Frontend/blob/9fd3681c686cde92292353e0934297234a99588f/docs/qa/responsive-phase3/approvals-filtered-375.png) · [상태 이력 원본](https://github.com/amina69/PetAd-Frontend/blob/9fd3681c686cde92292353e0934297234a99588f/docs/qa/responsive-phase3/adoption-timeline-375.png) · [필터 이미지](evidence/approvals-filtered-375.png) · [이력 이미지](evidence/adoption-timeline-375.png) | 선택한 상태·카드 라벨·좁은 폭에서 상태 정보가 겹치는 실제 사례. 파일명 375는 원본 프로젝트의 검수 명칭이며 위 수치는 이미지 픽셀 크기다. |
| PetAd 채팅 문서 | [원본](https://github.com/amina69/PetAd-Frontend/blob/9fd3681c686cde92292353e0934297234a99588f/docs/features/messaging.md) | 인증된 대화함·대화별 주소와 전송 복구를 설명하는 문서 근거. 채팅 화면은 직접 조작하거나 시각 검수하지 않았다. |

| 자료 | SHA-256 |
|---|---|
| Thunder 목록 | 45c0c2627ef0f2698c3d18378eea345e603e237461eca485dc3e2fc9e0f6aa5d |
| Thunder 댓글 | faad97a78988c15fda1121775eb47fbd962c7e11f083015a290e33ec8ace4c15 |
| Pets Adoption App | fb11b5b70a5d3af0a9fe6d8386337dae85e865ab3f9abbcab9d560247f65d727 |
| PetAd 필터 | 42e82ff1449846735268c07c85c7786964a94d5bf598981f375058bbbe0d15af |
| PetAd 상태 이력 | 68d4ec53db3e45770d4a0fa7ef854bbb1f4f11577425e0da79320ddf2c2dd9e0 |

## 내부 시안

기존 BugMap 마이페이지 Figma의 실제 PNG 내보내기를 같은 날짜에 열어 봤다. 390×844 기준이며 Figma 현재 원격 편집본을 다시 조회하지 않았다. [Figma 프레임과 원본 캡처 매핑](../../bugmap-my-page-harness/06-figma/node-map.json) · [제작 및 검증 기록](../../bugmap-my-page-harness/06-figma/change-log.md)

| 캡처 | SHA-256 |
|---|---|
| [내 커뮤니티 글 기본](../../bugmap-my-page-harness/06-figma/captures/my-posts--default.png) | 57718bef70311c397c9cd9b2cbe03c2484c7a75c8aeb58c823c763927e32af4d |
| [빈 목록](../../bugmap-my-page-harness/06-figma/captures/my-posts--empty.png) | c1b0600b7092756511d7fb838087d29641a556372de927ed3b3cd59f1ef39665 |
| [조회 실패](../../bugmap-my-page-harness/06-figma/captures/my-posts--error.png) | 1a48eec45bb8c24f6307b546e0b654d2958b9e2c6c6e1fd17e789b505d1c2ea5 |
