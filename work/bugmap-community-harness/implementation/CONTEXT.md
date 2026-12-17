# 커뮤니티 조회 구현 재개 기록

2026-12-18 · 기준 f8e8f11 · 제품 3cdce62 · 수용 검사 ad9bbcc

## 구현 경계

- 디자인 하네스 8단계와 사용자 승인 후 라이브 40개 프레임을 다시 읽은 구현 검사가 통과했다. 요청과 실제 채널 정보는 로컬 전용이다. 새 구현 요청은 해당 작업의 최신 관찰과 사용자 승인이 필요하다.
- [첫 구현 인계 기준](../08-handoff/implementation-notes.md)의 조회 범위만 연결했다. 개발 모드 또는 빌드 시 EXPO_PUBLIC_BUGMAP_COMMUNITY_READ=1로 지도와 마이에서 진입한다. 작성과 문의 등 후속 기능은 노출하지 않는다.
- [조회 계약](../../../docs/TDD.md#커뮤니티-첫-조회-계약--2026-12-18)과 [마이그레이션](../../../server/prisma/migrations/20261218000000_community_read/migration.sql)을 사용한다. 실제 서비스 DB에 적용하거나 배포하지 않았다.

## 개발용 웹 프록시 검토 대기

기존 Metro 설정의 GET 허용 목록에 /v1/posts 및 /v1/adoptions 계열이 빠져 있어 기본 개발 웹 서버에서는 새 요청이 API로 전달되지 않는다. metro.config.js는 구현 하네스 보호 대상이다. review/community-web-proxy 작업 폴더에 별도 검토용 변경 두 줄을 준비했다. 기능 커밋에는 포함하지 않았다. 새 경로 5개가 전달되고 POST 5개와 분양 댓글 조회가 제외되는 것을 로컬에서 확인했다. 관리자가 별도 기준 변경으로 검토한 뒤 일반 Metro 환경에서 다시 확인한다.

## 재현

임시 스키마를 사용하는 로컬 PostGIS와 테스트 저장소를 실행하고 루트에서 아래 명령을 실행한다. 브라우저 검사는 자체 루프백 원본에서 Expo 웹 번들을 제공하고 같은 원본의 /v1/을 실제 Nest 서버로 전달한다. OAuth 제공자 대신 테스트 로그인으로 세션을 준비한다.

```sh
export AUTH_TEST_DATABASE_URL=postgresql://bugmap:bugmap_local@127.0.0.1:55432/bugmap
export MEDIA_TEST_S3_URL=http://127.0.0.1:8333
npm --prefix server test
node --test server/test/community-read.browser.mjs
npm run test:my-page-browser
```

화면 확인은 360×800 및 390×844 Chromium에서 수행한다. 개별 사진 URL 권한은 API 테스트에서 서명 대역으로 검사한다. 기기별 큰 글자, 실제 소셜 로그인 복귀와 운영 미디어 표시, iOS·Android 실기기 조작은 미검증이다.
