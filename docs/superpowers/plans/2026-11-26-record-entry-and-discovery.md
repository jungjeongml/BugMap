# 발견·채집 기록 작성, 저장, 조회 Implementation Plan

> **구현 담당자**는 `superpowers:subagent-driven-development` 또는 `superpowers:executing-plans`를 적용하고 체크박스로 검증 결과를 기록한다.

**목표** — 작성자가 사진을 포함한 기록을 저장하고 내 기록에서 열며, 다른 로그인 사용자가 공개 좌표가 있는 기록을 발견 지도에서 확인할 수 있다.

**구조** — NestJS가 기존 세션을 재사용해 PostGIS 기록과 비공개 S3 사진을 다룬다. NestJS DTO에서 OpenAPI를 내보내고, Expo는 `@hey-api/openapi-ts`가 생성한 Fetch SDK로 업로드 예약·확인과 기록 저장·조회를 호출한다.

**기술** — Expo SDK 58, React Native, Mapbox, NestJS 11, Prisma 7, PostgreSQL/PostGIS, SeaweedFS, AWS SDK v3, Sharp, Hey API.

**설계** — [승인된 설계서](../specs/2026-11-26-record-entry-and-discovery-design.md)

## 전체 제약

- 사진 1~3장, 입력 장당 10MB, 게시용 JPEG, 미연결 사진 TTL 24시간, 공개 위치는 개발 기준 500m 격자 중심이다.
- 위치 선택·건너뛰기, 390×844 작성 및 묶음 상태, 내 기록은 승인 설계서가 연결한 최신 화면 명세와 핸드오프를 따른다. 아이콘은 Lucide 컴포넌트를 사용한다.
- 로그인한 iOS·Android·웹을 지원한다. 웹은 동일 출처 쿠키와 쓰기 요청의 `Origin`을 검증하고, 앱은 기존 Bearer 세션을 사용한다.
- 서버 코드는 `.mts`와 `.mjs` import를 유지한다. DB는 기존 `server/src/database/prisma.mts`를 사용한다. 작업 시작 시 기존 `server/package.json`과 lockfile의 사용자 변경을 보존한다.
- 기록 기능의 마이그레이션을 적용한다. 내용 편집·위치 추가·삭제, 지도 검색 필터와 반경, 운영 버킷 구성은 후속 범위다.

## 집중 검토

1. 업로드 주소가 만료되기 전에 같은 임시 키에 덮어써도 이미 검증한 사진은 바뀌지 않는다. 작업 2.
2. 같은 멱등 키로 동시에 저장하거나 응답을 잃고 재시도해도 한 건만 생성된다. 작업 3.
3. 위치 없는 기록 및 원래 좌표는 다른 계정의 목록·상세·사진 응답에서 조회되지 않는다. 작업 3.
4. 중간 페이지 조회 실패나 이전 영역 응답 도착 시 잘린 집합으로 묶음 건수를 표시하지 않는다. 작업 6.
5. 사진 업로드가 끝난 뒤 저장만 실패했을 때 초안과 사진 ID를 보존하며, 사용자가 데이터를 바꾸면 새 멱등 키를 사용한다. 작업 5.

## 파일과 실행 단계

계획과 승인 설계서를 별도 커밋으로 남긴 뒤 기능 브랜치에서 구현한다. 저장소 개발 워크플로에 따라 Coding, 독립 Testing, Review 순으로 넘긴다. 운영 환경 변경은 승인된 최종 후보에서 진행한다. [개발 워크플로](../../development-workflow.md)

서버 검사의 기본 명령은 `npm --prefix server test`다. 테스트용 PostgreSQL 연결은 `AUTH_TEST_DATABASE_URL`, 통합 S3 연결은 테스트 환경 설정으로 전달한다. 서버 빌드 이후 특정 시나리오는 `node --test --test-name-pattern='<시나리오>' server/test/record-entry.test.mjs` 또는 `server/test/media.test.mjs`로 단독 재현한다.

### 1. 스키마와 요청 인증

**파일** — `server/prisma/migrations/20261126010000_record_entry/migration.sql`, `server/src/auth/auth-request.mts`, `server/src/auth/auth.controller.mts`, `server/test/record-entry.test.mjs`.

**인터페이스** — `authenticateRequest(request: Request, store: AuthStore, webOrigin?: URL): Promise<{ userId: string }>`를 후속 기록·미디어 컨트롤러에서 호출한다. 브라우저 쓰기 요청의 `Origin` 불일치는 403, 세션 없음·만료·폐기는 401이다.

- [ ] PostgreSQL 테스트에서 인증 마이그레이션 적용 후 `sightings` 등 네 테이블과 GiST 인덱스가 생성되는지 검사한다. 위치 없는 삽입 성공, 잘못된 종류·공개 위치와 정확 위치 불일치·음수 사진 순서 거부를 단언한다. 인증 테스트에서는 쿠키 요청의 잘못된 `Origin`은 403이고 Bearer는 세션의 `userId`를 얻는지 확인한다.
- [ ] 신규 검사만 실행했을 때 마이그레이션 또는 인증 helper가 없어 실패하는지 확인한다.
- [ ] 기존 인증 DB를 보존하며 `media_assets`, `sightings`, `sighting_photos`, `idempotency_requests`와 필요한 `CHECK`·인덱스를 추가한다. 전체 Prisma 스키마에는 후속 게시판·채팅 모델이 있으므로 기능별 SQL을 검토한다. PostGIS를 `public` 스키마에 준비하고 테스트 마이그레이션과 연결의 검색 경로에서 테스트 스키마와 확장 스키마를 확인한다. 세션 쿠키명·파싱·스코프·Origin 검사를 재사용한다.
- [ ] 임시 스키마에서 인증과 기록 마이그레이션을 순서대로 적용한다. 전체 서버 테스트에서 기존 인증과 신규 검사가 모두 통과하면 작업을 커밋한다.

### 2. 로컬 S3 업로드와 검증된 사진

**파일** — `compose.yaml`, `server/package.json`, `server/.env.example`, `server/src/media/media.{module,controller,dto,store}.mts`, `server/src/media/object-storage.mts`, `server/src/app.mts`, `server/src/main.mts`, `server/test/media.test.mjs`.

**인터페이스** — `POST /v1/media/upload-intents`의 `{ mimeType, byteSize }`는 `{ mediaId, uploadUrl, expiresAt }`를 반환한다. `POST /v1/media/{id}/complete`는 `{ mediaId, status: 'uploaded' | 'attached' }`를 반환한다. `signMediaRead(objectKey: string, variant: 'image' | 'thumbnail'): Promise<string>`를 기록 조회에서 사용한다.

- [ ] 실제 로컬 S3에 파일을 올려 완료 성공, 타인·미업로드·만료·크기 및 형식 불일치 거부, 완료 재호출에서 같은 결과를 단언한다. GPS EXIF가 든 이미지로 게시 이미지·썸네일의 위치 메타데이터 제거를 검사하고, 같은 서명 URL로 임시 객체를 덮어써도 게시 객체 바이트가 같은지 확인한다.
- [ ] 신규 테스트가 API 등록 전 실패하는지 확인한다.
- [ ] 접근 키가 있는 비공개 버킷과 영속 볼륨을 Compose에 추가한다. 브라우저 허용 출처와 서명 URL의 호스트를 설정 가능하게 한다. 서명 쓰기 대상은 임시 키로 한정하고 서버는 원본 크기·디코딩 형식·픽셀 제한을 확인한다. Sharp로 메타데이터 없이 JPEG와 썸네일을 만들고, 처리 시도별 키 중 최초로 DB에 확정된 결과만 읽기에 사용한다. 만료 미연결·임시 객체의 정리와 연결된 객체 보존을 검사한다.
- [ ] `docker compose config --quiet` 및 실제 버킷 통합 테스트로 비공개 객체·CORS·서명 URL을 검증한 뒤 커밋한다.

### 3. 기록 생성·내 목록·지도·상세

**파일** — `server/src/sightings/sightings.{module,controller,dto,store}.mts`, `server/src/app.mts`, `server/test/record-entry.test.mjs`.

**인터페이스** — `createSighting`은 `Idempotency-Key`와 `{ mediaIds, speciesLabel, kind, occurredAt, location?, description? }`를 받아 201 `{ id }`를 반환한다. `location`은 `{ longitude, latitude }`다. `listMySightings` 및 `listMapSightings`는 `{ items, nextCursor }`를 반환한다. 지도 요청의 `bbox`는 서·남·동·북 순서다. `getSighting`은 `publicLocation`, 선택 `exactLocation`, `photos`, `author`, `createdAt`, `occurredAt`, `description`을 포함한다. 경로는 승인 설계서의 표를 따른다.

- [ ] 0장·4장·중복 사진·잘못된 좌표·타인 사진·미완료 사진을 각각 거부하는 테스트를 작성한다. 동일 키·동일 요청 2개에서 같은 ID와 레코드 1건, 동일 키·다른 내용에 409, 서로 다른 키로 같은 사진을 쓰면 한 건만 성공하는지 단언한다.
- [ ] 두 계정으로 내 기록과 타인 상세를 검사한다. 위치 없는 기록은 본인 조회에 포함되고 타인 상세는 404, 지도에서는 제외되며 공개 상세에는 `exactLocation`이 없어야 한다. 동점 발견 시각의 페이지 경계에서 중복이 없고, 날짜변경선을 가로지르는 지도 영역에서 양쪽 기록이 포함되는지 확인한다.
- [ ] 신규 검사가 라우트 등록 전 실패하는지 확인한다.
- [ ] 요청 본문을 정규화하고 키별 동시성을 잠금과 DB 고유 제약으로 제어한다. 사진 연결·첨부 상태·멱등 응답은 한 DB 트랜잭션에 저장한다. PostGIS 좌표 처리는 매개변수화된 SQL을 사용한다. 조회 정렬은 `(occurredAt DESC, id DESC)`를 적용하고, 권한을 확인한 뒤에만 사진 읽기 URL을 발급한다.
- [ ] 새 기록 통합 테스트와 기존 인증 회귀 테스트가 통과하면 커밋한다.

### 4. OpenAPI 명세와 Expo SDK

**파일** — `server/src/openapi/export-openapi.mts`, `server/src/app.mts`, 미디어와 기록의 컨트롤러·DTO, `server/package.json`, Expo 루트의 `package.json`, `openapi-ts.config.ts`, `openapi/bugmap.json`, `src/api/generated/`, `src/api/client.ts`, `metro.config.js`.

**인터페이스** — `createMediaUploadIntent`, `completeMediaUpload`, `createSighting`, `listMySightings`, `listMapSightings`, `getSighting`을 생성 함수로 제공한다. `npm run api:generate`는 DB 접속 없이 명세와 SDK를 만들고 `npm run api:check`는 재생성 결과의 차이를 검사한다.

- [ ] 명세 검사에 각 operation ID, 에러 응답, `Idempotency-Key`, 보안 스킴, 정확 좌표가 지도 응답 스키마에 없음을 단언한다. SDK 타입 검사로 작성·조회 함수의 요청과 응답을 확인한다.
- [ ] 생성 전 명세 또는 SDK 검사 실패를 확인한다.
- [ ] 서버 DTO의 입력 파싱·오류와 Swagger 데코레이터를 맞춘다. 앱 구성에서 DB나 소셜 로그인 연결 없이 명세를 내보내게 하고, Expo에 `@hey-api/openapi-ts`를 개발 의존성으로 설치한다. 웹 프록시는 해당 메서드와 `/v1/media`, `/v1/sightings` 경로만 전달하며 쿠키·Origin·멱등 헤더를 보존한다. 앱의 Fetch SDK는 기존 Bearer 세션을 읽고, 두 환경 모두 서명된 S3 주소로 앱 인증 헤더를 보내지 않는다.
- [ ] 생성 스크립트를 연속 두 번 실행해 같은 산출물을 확인한다. API 검사, Expo 타입 검사, 웹 쿠키 요청과 모바일 Bearer 요청 테스트가 통과하면 커밋한다.

### 5. 작성 화면과 사진·위치 선택

**파일** — `src/features/records/entry/RecordEntryScreen.tsx`, `src/features/records/entry/recordDraft.ts`, `src/features/records/entry/recordDraft.test.mjs`, 플랫폼별 사진·위치 어댑터, `src/features/records/recordsApi.ts`, `src/features/discovery-map/DiscoveryMapScreen.tsx`, `src/features/auth/AuthFlow.tsx`, `app.json`.

**인터페이스** — `RecordEntryScreen`은 닫기와 `onSaved(id: string)`을 제공한다. `submitRecord(draft, attempt)`는 생성 SDK를 호출하며 `attempt`에 현재 입력의 멱등 키와 완료된 사진 ID를 유지한다.

- [ ] 0장·필수 입력 누락은 제출 불가, 1장과 3장은 다른 필수값을 채우면 제출 가능, 위치 미선택은 허용인지 검사한다. 기존 사진 2장 상태의 초과 선택과 위치 선택 취소가 입력을 보존하는지 확인한다. DB 저장 실패 뒤 수정 없는 재시도에서는 같은 사진 ID와 키, 입력 변경 뒤에는 새 키를 사용하는지 단언한다.
- [ ] 새 폼 상태·저장 테스트가 기능 구현 전 실패하는지 확인한다.
- [ ] 기존 지도 버튼을 활성화하고 작성·위치 선택 화면을 연결한다. 날짜·시간을 현지 시간에서 해석하고 ISO UTC로 전송한다. 현재 위치를 얻지 못해도 핀을 직접 놓을 수 있게 한다. 사진 촬영·첨부·개별 삭제, 초안 이탈 확인, 저장 진행·재시도, 안전 영역과 키보드 반영을 구현한다.
- [ ] `npm test`, `npm run typecheck`를 실행하고 웹 390×844에서 0장과 3장·저장 실패를 캡처한 뒤 커밋한다.

### 6. 지도 묶음·내 기록·상세와 통합 검증

**파일** — `src/features/records/mine/MyRecordsScreen.tsx`, `src/features/records/detail/RecordDetailScreen.tsx`, `src/features/discovery-map/RecordClusterPanel.tsx`, 플랫폼별 `DiscoveryMapSurface`, `src/features/discovery-map/DiscoveryMapScreen.tsx`, `src/features/discovery-map/recordViewport.test.mjs`, `server/README.md`, `docs/TDD.md`, `memory/progress.md`.

**인터페이스** — `DiscoveryMapSurface`는 지도 이동 완료 영역, 선택 가능한 기록·묶음 이벤트와 레이어 결과를 화면에 전달한다. 묶음 이벤트는 `recordId` 목록으로 회수한 같은 공개 데이터 집합을 패널에 전달한다. `onSaved(id)`는 카메라를 유지하며 영역과 내 기록을 갱신한다.

- [ ] 영역 전환 중 이전 응답 및 실패한 중간 페이지가 묶음을 바꾸지 않고, 1,001건에서는 확대 안내를 표시하는지 테스트한다. 같은 공개 좌표의 두 ID가 다른 상세를 열고 뒤로 가면 선택·스크롤을 복원하는지 검사한다.
- [ ] 새 영역 검사와 두 계정 통합 흐름이 조회 연결 전 실패하는지 확인한다.
- [ ] 내 기록과 상세를 실제 SDK에 연결한다. 현재 영역의 결과가 완전히 들어온 경우에만 묶음을 갱신한다. 작은 화면과 글자 확대에서 마지막 행으로 스크롤할 수 있도록 하고 패널 높이에 따라 Mapbox 출처를 배치한다.
- [ ] 두 계정으로 위치 미지정/지정 기록을 작성하고 예상 지도·목록·상세 및 사진을 확인한다. 390×844의 묶음 3건·4건 이상, 큰 글자, 출처 조작과 상세 복귀를 캡처한다. iOS·Android의 카메라·GPS·서명 URL 검증은 실행 결과를 각각 기록한다.
- [ ] 신규 작업 및 독립 검증에서 `npm test`, `npm run typecheck`, `npm run api:check`, `npm run export:web`, 로컬 PostgreSQL·S3 서버 테스트를 실행한다. 실제 실행 명령, 후보 커밋 SHA, 캡처 및 미검증 항목을 남기고 독립 리뷰에 넘긴다.
