# BugMap 개발 서버

Node.js 22.13 이상에서 실행한다. NestJS 서버는 PostgreSQL에 계정, 세션과 발견 기록을 저장하고 비공개 S3 호환 버킷에 사진을 저장한다. 로컬 DB와 버킷은 Docker Compose로 실행한다.

```sh
docker compose up -d --wait db media
cd server
npm ci
test -f .env || cp .env.example .env
npm run db:deploy
npm start
```

`.env`에서 `AUTH_PUBLIC_ORIGIN`에 기기가 접속할 수 있는 HTTPS 도메인을 넣고, 사용할 제공자의 설정을 채운다. 사용하지 않는 제공자는 해당 변수 그룹 전체를 비워 둔다. 서버는 기본적으로 `127.0.0.1:3000`에서 수신한다. ngrok이나 HTTPS 리버스 프록시가 백엔드의 `PORT`로 요청을 전달하도록 설정하고, 앱의 `EXPO_PUBLIC_BUGMAP_AUTH_API_URL`에는 같은 HTTPS origin을 넣는다. Apple 콜백에는 localhost나 IP 주소 대신 공개 도메인이 필요하다. 프록시 요청 로그에는 인증 URL의 쿼리, 요청 본문, 인증 헤더·쿠키를 남기지 않는다.

## Swagger API 문서

서버 설정을 마쳤다면 `server/`에서 다음 명령으로 Swagger를 켜고 서버를 시작한다.

```sh
SWAGGER_ENABLED=true npm start
```

- [Swagger UI](http://127.0.0.1:3000/docs)에서 발견 기록과 사진 API의 요청·응답 스키마를 확인할 수 있다. 앱 액세스 토큰이 있으면 **Authorize**에 입력해 API를 호출할 수 있다.
- [OpenAPI JSON](http://127.0.0.1:3000/docs-json)은 Expo SDK 생성에 쓰는 [OpenAPI 명세](../openapi/bugmap.json)와 같은 코드로 생성한다.

서버의 `PORT`를 변경했다면 URL에도 같은 포트를 사용한다. 문서 경로는 기본적으로 비활성화된다. 활성화 중에는 서버 앞에 둔 프록시가 문서 경로를 전달하는 경우 프록시에서도 열 수 있다.

## 서버 구조

- `src/main.mts`에서 설정을 읽고 서버를 시작한다. `src/app.mts`가 Nest 모듈과 공통 HTTP 설정, 상태 확인을 맡는다.
- `src/auth/`에 인증 모듈, 컨트롤러, 제공자 연동과 계정·세션 저장소를 둔다.
- `src/media/`에서 사진 업로드와 읽기 URL을 발급하고, `src/sightings/`에서 발견 기록을 저장하고 조회한다.
- `src/database/`에 Prisma 연결을 둔다. 스키마와 마이그레이션은 `prisma/`, 운영 스크립트는 `scripts/`, 통합 테스트는 `test/`를 사용한다.

## 로컬 데이터베이스

Compose의 DB 포트는 `127.0.0.1:55432`이고 PostGIS가 설치된다. `postgres-data` 볼륨에 데이터가 남는다. `docker compose down`으로 컨테이너를 중지하고, 볼륨을 삭제하는 `down -v`는 로컬 데이터를 초기화할 때만 사용한다. Compose의 기본 비밀번호는 로컬에서만 사용한다.

다음 명령은 프로젝트 루트에서 닉네임과 PostGIS 버전을 조회한다.

```sh
docker compose exec db psql -U bugmap -d bugmap -c 'SELECT id, display_name FROM users;'
docker compose exec db psql -U bugmap -d bugmap -c 'SELECT PostGIS_Full_Version();'
```

### 기존 SQLite 개발 계정 이관

기존 SQLite 인증 서버를 먼저 중지해 계정 쓰기를 멈춘다. `server/.env`에 기존 OAuth 설정과 새 PostgreSQL `DATABASE_URL`을 넣고 마이그레이션을 적용한다. 아래 이관이 성공하면 PostgreSQL 인증 서버를 시작한다. 기존 SQLite 파일을 읽기 전용으로 열어 계정 ID, 닉네임, 소셜 연결을 복사한다. 같은 원본으로 다시 실행할 수 있고, 대상 데이터와 충돌하면 트랜잭션을 취소한다. 전환 후 사용자는 다시 로그인해 새 세션을 발급받는다.

```sh
npm run db:deploy
npm run build
node --env-file-if-exists=.env scripts/import-sqlite-auth.mjs /absolute/path/to/.bugmap-auth.sqlite3
npm start
```

## 로컬 사진 저장소

`media` 서비스는 `127.0.0.1:8333`에서 서명 요청을 받는 비공개 SeaweedFS 버킷을 만들고 `media-data` 볼륨에 파일을 보관한다. 기록 작성을 사용하려면 `server/.env.example`의 `MEDIA_S3_*` 항목을 `server/.env`에 채운다.

서버에서 접근하는 주소는 `MEDIA_S3_ENDPOINT`로 설정한다. Compose의 저장소 포트는 루프백에 바인딩된다. 키는 Compose와 서버에서 같은 값을 쓴다. 기본 브라우저 허용 출처는 `http://localhost:8081`, `http://127.0.0.1:8081`이다. 별도 저장소 HTTPS 주소를 쓰는 경우 Expo 웹 주소가 바뀌면 Compose의 `MEDIA_S3_ALLOWED_ORIGINS`에도 반영한다.

실기기 개발 테스트에서 인증 서버의 ngrok 주소를 사진에도 사용하려면 `server/.env`에 `MEDIA_S3_PROXY_VIA_API=true`를 넣고 `MEDIA_S3_PUBLIC_ENDPOINT`는 비워 둔다. `npm --prefix server start`로 서버를 재시작하면 기존 `AUTH_PUBLIC_ORIGIN`이 사진의 서명 주소에도 사용된다. 저장소는 루프백에서 실행되며, 개발 프록시는 만료 전에 서버가 서명한 업로드·조회만 전달한다. 서버를 다시 시작하면 기존 단기 URL은 만료되므로 앱에서 업로드를 다시 시도하거나 기록 상세를 새로 연다. ngrok은 `--inspect=false`로 실행하고 프록시 요청 로그에 서명 URL 경로를 남기지 않는다.

별도 HTTPS 저장소를 사용할 때는 `MEDIA_S3_PUBLIC_ENDPOINT`에 해당 주소를 넣는다. 두 설정을 모두 비우면 URL이 `127.0.0.1:8333`으로 발급돼 같은 Mac의 브라우저에서 사용할 수 있다. 별도 터널을 만드는 경우 다음처럼 설정한다.

1. `server/.env`의 `MEDIA_S3_ACCESS_KEY`와 `MEDIA_S3_SECRET_KEY`를 각각 `openssl rand -hex 16`, `openssl rand -hex 32`로 생성한 값으로 교체한다. 기존 `MEDIA_S3_BUCKET`과 `MEDIA_S3_ENDPOINT`를 사용한다.
2. 프로젝트 루트에서 `docker compose --env-file server/.env up -d --no-deps media`를 실행한다. Compose가 같은 키로 컨테이너를 갱신하고 `media-data` 볼륨의 사진을 계속 사용한다.
3. 별도 Mac 터미널에서 `cloudflared tunnel --url http://127.0.0.1:8333`을 실행한다. 발급된 HTTPS 주소를 `server/.env`의 `MEDIA_S3_PUBLIC_ENDPOINT`에 넣고 `npm --prefix server start`로 인증·기록 서버를 재시작한다. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
4. iPhone에서 새 사진으로 업로드와 기록 저장을 시도하고, 저장한 기록의 사진이 다시 열리는지 확인한다. 터널을 다시 열어 주소가 바뀌면 `MEDIA_S3_PUBLIC_ENDPOINT`를 갱신하고 서버를 다시 시작한다.

사진마다 10 MiB까지 허용한다. 업로드와 읽기 URL의 유효 기간은 5분이다. 연결되지 않은 업로드는 예약한 지 24시간 후 정리 대상이 된다. 서버는 15분 간격으로 정리하며 연결된 사진의 게시 이미지와 썸네일을 유지한다.

## 인증 제공자 등록 전 HTTPS 확인

개발 서버 주소를 먼저 등록해야 할 때는 `.env`의 `AUTH_ALLOW_UNCONFIGURED=true`를 사용한다. 제공자가 준비되기 전에도 `GET /healthz`가 HTTP 200과 `authentication: unconfigured`를 반환한다. 각각의 로그인 요청은 앱으로 돌아가 제공 준비 상태를 알린다. 등록을 마친 제공자의 값을 넣고 인증 서버만 다시 시작하면 같은 콜백 주소를 쓸 수 있다. 기본값은 제공자를 하나 이상 설정해야 서버가 시작된다.

Cloudflare Quick Tunnel을 사용한 테스트 주소는 터널 프로세스가 살아 있는 동안 유지된다. 테스트 중에는 Mac과 터널을 켜 둔다. 새 주소가 나오는 경우 서버의 `AUTH_PUBLIC_ORIGIN`, 앱의 `EXPO_PUBLIC_BUGMAP_AUTH_API_URL`, 콘솔에 등록한 콜백을 함께 바꾼다. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

## 제공자 설정

| 제공자 | 등록 | HTTPS 콜백 경로 |
| --- | --- | --- |
| Kakao | Kakao Login을 활성화하고 REST API 키와 Client Secret을 등록한다. REST API 키 설정에 콜백 URL을 추가한다. | `/v1/auth/callback/kakao` |
| Google | Google Auth Platform에서 Web application OAuth 클라이언트를 만들고 Authorized redirect URIs에 콜백 URL을 추가한다. 개발 프로젝트는 Testing 상태로 유지할 수 있다. 현재 앱은 `openid`만 요청한다. | `/v1/auth/callback/google` |
| Apple | Sign in with Apple을 활성화한 기본 App ID에 Services ID를 연결한다. Domains and Subdomains와 Return URLs를 등록하고 Sign in with Apple 키를 만든다. | `/v1/auth/callback/apple` |

콘솔에서 발급한 비밀값은 로컬 `server/.env`에 저장한다. 이 파일은 Git에서 제외한다. Apple의 `.p8`는 발급 직후 다운로드해 보관한다.

등록할 전체 URL은 `AUTH_PUBLIC_ORIGIN`과 표의 콜백 경로를 합친 값이다. Apple 키의 PKCS#8 PEM을 한 줄로 입력할 경우 `.env`의 `APPLE_PRIVATE_KEY`에 작은따옴표로 감싸서 넣고 각 줄바꿈을 리터럴 `\n`으로 표기한다. 제공자 비밀값은 서버 환경에만 저장한다.

## 웹 로그인

`AUTH_WEB_ORIGIN`을 지정하면 카카오·Google 웹 인증을 사용할 수 있다. Expo 개발 서버는 `http://localhost:8081`을 사용하고 앱 환경의 `EXPO_PUBLIC_BUGMAP_WEB_AUTH_ORIGIN`에도 같은 값을 넣는다. 브라우저 주소의 호스트와 포트까지 일치해야 한다. 제공자 콘솔에는 위 표의 공개 HTTPS 서버 콜백을 등록한다.

브라우저는 공개 인증 서버의 `/v1/auth/web/authorize/:provider`에서 로그인을 시작한다. 서버가 제공자 콜백을 확인하고 웹 앱으로 돌려보내면, 웹 앱은 동일 출처의 `/v1/auth/web/exchange`에서 일회용 코드를 교환한다. 쿠키 세션은 `/v1/auth/web/session`으로 조회하고 `/v1/auth/web/logout`으로 폐기한다.

닉네임 저장에는 동일 출처의 `POST /v1/auth/web/nickname`을 사용한다. 웹 프록시는 이 경로도 원래 요청의 쿠키와 Origin 헤더를 유지해 인증 서버에 전달해야 한다. 모바일은 Bearer 인증으로 `POST /v1/auth/nickname`을 호출한다.

이미 저장한 닉네임은 웹의 `POST /v1/auth/web/nickname/edit` 또는 모바일의 `POST /v1/auth/nickname/edit`로 수정한다. 웹 프록시는 수정 경로와 본인 기록에 위치를 추가하는 `PATCH /v1/sightings/:id/location`도 같은 방식으로 전달한다.

Expo의 Metro 개발 서버는 이 네 API와 기록·미디어 요청을 로컬 서버로 전달한다. 앱 환경의 `BUGMAP_WEB_AUTH_LOCAL_PORT`는 인증 서버의 `PORT`가 3000과 다를 때 사용한다. 웹을 배포할 때는 앱과 동일한 HTTPS 호스트에서 인증·미디어·기록 API를 서버로 전달하도록 리버스 프록시를 구성한다.

[Kakao Login REST API](https://developers.kakao.com/docs/en/kakaologin/rest-api) · [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) · [Apple 웹 로그인 설정](https://developer.apple.com/documentation/signinwithapple/configuring-your-webpage-for-sign-in-with-apple) · [Apple 토큰 교환](https://developer.apple.com/documentation/SigninwithAppleRESTAPI/Generate-and-validate-tokens)

## 세션과 검증

- 제공자 state는 10분 동안 유효하며 시작 브라우저의 보안 쿠키에 연결된다. Google과 Kakao에는 서버가 별도의 S256 PKCE를 사용한다. Apple은 `form_post`로 콜백하며 서명된 클라이언트 JWT를 사용한다.
- 앱으로 돌아가는 1회용 코드는 60초 동안 유효하다. 서버는 교환할 때 앱 콜백 주소, 제공자, S256 검증값을 확인한다. Google과 Apple은 검증된 `sub`를, Kakao는 인증된 사용자 조회의 `id`를 사용한다.
- 액세스 토큰은 15분, 갱신 세션은 처음 로그인부터 최대 30일 동안 유효하다. 서버는 토큰 해시를 저장한다. 갱신 시 두 토큰을 모두 회전시키며, 로그아웃하면 해당 세션의 액세스와 갱신을 폐기한다. 갱신 응답을 잃어버린 앱은 이전 토큰으로 같은 세션을 로그아웃할 수 있다. 액세스 토큰은 `GET /v1/auth/me`에 Bearer 헤더로 전달해 확인할 수 있다.
- `AUTH_TEST_DATABASE_URL`을 설정한 뒤 `npm test`를 실행한다. 테스트는 PostgreSQL과 PostGIS의 임시 스키마에 인증·기록 마이그레이션을 적용하고 제공자 응답을 주입한다. 테스트 계정에는 스키마를 만들 권한이 필요하다. 로컬 Compose DB에 대해 실행하려면 `server/`에서 다음 명령을 사용한다.

  ```sh
  AUTH_TEST_DATABASE_URL=postgresql://bugmap:bugmap_local@127.0.0.1:55432/bugmap npm test
  ```

  `npm run typecheck`로 서버 타입을 검사한다. 제공자 앱 등록 후 기기에서 HTTPS 로그인, 취소, 재실행 후 세션 복구, 로그아웃을 검증한다.

실제 개발 버킷의 비공개 접근, 서명 URL, CORS를 함께 검사하려면 `MEDIA_TEST_S3_URL=http://127.0.0.1:8333`을 설정해 같은 테스트를 실행한다. 버킷이 Compose 기본값과 다르면 `MEDIA_TEST_S3_BUCKET`, `MEDIA_TEST_S3_ACCESS_KEY`, `MEDIA_TEST_S3_SECRET_KEY`도 설정한다.

프로젝트 루트에서 다음 명령으로 DB나 인증 제공자에 접속하지 않고 기록 API의 명세를 내보낸다. 명세와 Expo SDK를 함께 갱신하려면 `npm run api:generate`, 생성 결과가 일치하는지 확인하려면 `npm run api:check`를 실행한다.

```sh
npm --prefix server run --silent api:export -- openapi/bugmap.json
```
