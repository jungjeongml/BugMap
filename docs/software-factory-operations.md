# BugMap 팩토리 운영 설정

명령은 BugMap 저장소 루트에서 실행한다. 설치와 키 등록은 각 복제본에만 적용된다. 이슈에 적힌 경로나 명령을 사용하지 않는다.

## 1. 역할별 키 준비

같은 Mac 계정에서 OpenSSL 3 이상과 [key.sh](../tools/software-factory/ops/key.sh)를 사용해 역할별 Ed25519 서명 키를 만든다. 계정을 분리해도 된다. 같은 계정에서는 두 개인키 파일에 모두 접근할 수 있으므로 서로 다른 암호를 권장한다.

검증 키가 이미 있으면 이 단계는 건너뛴다.

```sh
sh tools/software-factory/ops/key.sh init verification
```

리뷰 키를 만든다.

```sh
sh tools/software-factory/ops/key.sh init review
```

암호는 직접 입력하고 안전하게 보관한다. 개인키는 `~/.config/bugmap-factory/` 아래 `verification.pem`과 `review.pem`에 AES-256-CBC로 암호화해 저장한다. 기존 키를 덮어쓰지 않는다. 화면에 출력된 verification 또는 review로 시작하는 **공개키 한 줄만** 저장소 관리자에게 전달한다. 공개키를 다시 보려면 init 대신 public을 쓴다. 개인키 파일, 암호, 토큰은 공유하지 않는다.

## 2. 검증 실행기와 신뢰할 공개키

관리자는 신뢰할 수 있는 경로로 각 키의 출처를 확인한다. 설치 명령은 실행기 사본을 Git 공용 디렉터리에 넣고 로컬 Git 설정에 경로를 등록한다. 각 검증·리뷰·게시 환경에서 같은 승인된 버전을 설치하고 두 공개키를 등록한다. 아래 trust에는 역할명 뒤의 Base64 값만 넣는다.

```sh
node tools/software-factory/ops/setup.mjs install
node tools/software-factory/ops/setup.mjs trust '<검증 공개키>' '<리뷰 공개키>'
node tools/software-factory/ops/setup.mjs status
```

같은 키를 두 역할에 쓰거나 기존 키를 임의 교체할 수 없다. runners는 실행 파일 일치 여부, publicKeys는 공개키 형식과 분리 여부, githubTokenPresent는 현재 프로세스의 토큰 유무를 나타낸다. 실제 검사 결과나 게시 권한을 보증하지 않는다.

## 3. 후보 검증

검증 환경에 앱·서버 의존성, Chrome, Docker Compose의 db와 media 서비스가 필요하다. 전용 테스트 DB만 사용한다. [5단계 입력 형식](software-factory.md#서명된-검증과-리뷰)을 따른다. 서명 키가 있는 환경에서는 신뢰할 수 있는 도구 버전과 검토한 후보만 실행한다. 검증을 마친 뒤 독립적으로 리뷰하고 각 역할에 맞는 키로 서명한다. 출력은 작업 트리 밖에 보관한다.

```sh
sh tools/software-factory/ops/key.sh sign verification < verify-input.json
sh tools/software-factory/ops/key.sh sign review < review-input.json
```

- acceptance는 서버 빌드 후 마이페이지 API 및 마이페이지·커뮤니티 Chromium 테스트를 로컬 PostGIS로 수행한다. 변경 기능의 추가 수용 기준은 별도로 확인한다.
- security는 앱과 서버의 개발 의존성을 포함한 npm audit를 수행한다. high 또는 critical이 하나라도 있거나 검사 실패 시 차단한다. origin/main 대비 추가된 코드에서 일부 비밀값 패턴도 검사한다. 탐지 범위는 [실행기](../tools/software-factory/ops/runner.mjs)에 정의돼 있다.
- device는 화면 변경 시 실제 기기에서 검증한 결과를 읽는다. 실기기를 조작하거나 본인 확인을 자동 수행하지 않는다. 검증 담당자가 자신의 홈 아래 `~/.config/bugmap-factory/devices/<전체 SHA>-<이슈 번호>.json`에 직접 기록한다. 아래는 필드 예시이며 실제 관찰값으로 채운다. 미실행·실패를 통과로 기록하지 않는다.

```json
{"sha":"<전체 SHA>","issue":13,"physical":true,"platform":"ios","model":"<기종>","tester":"<담당자>","checks":[{"scenario":"<검증 절차>","observed":"<관찰 결과>","status":"<passed 또는 failed>"}]}
```

## 4. 게시 전용 GitHub 권한

게시 담당자가 [GitHub의 세분화 토큰 설정](https://github.com/settings/personal-access-tokens/new)에서 소유자 jungjeongml, Only select repositories의 BugMap만 선택한다. Contents는 Read-only, Issues와 Pull requests는 Read and write로 설정한다. 짧은 만료일을 정하고 비밀 관리 도구에 저장한다. 이 토큰은 브랜치 푸시용이 아니다.

```sh
zsh tools/software-factory/ops/token-check.zsh
```

Mac에서는 위 조회 검사와 승인된 `publish --apply`의 리뷰 통과 후에만 [게시 토큰 로더](../tools/software-factory/ops/publisher-token.mjs)가 키체인의 계정 `jungjeongml`, 서비스 `BugMap Factory GitHub`를 읽는다. 미리보기에서는 키체인을 조회하지 않는다. 키체인 등록·갱신은 터미널에서 `security add-generic-password -a jungjeongml -s "BugMap Factory GitHub" -U -w`를 실행하고 안내에 따라 숨김 입력으로 진행한다. 토큰을 명령 인자나 저장소에 넣지 않는다.

명시적으로 주입된 `BUGMAP_GITHUB_TOKEN`이 우선한다. setup.mjs의 githubTokenPresent는 환경 변수만 확인하므로 키체인만 쓰는 경우 false가 정상이다. 다른 운영체제에서는 조회 검사 시 숨김 입력을 사용할 수 있다. 조회 성공만으로 쓰기 권한을 확인할 수 없다.

## 5. 병합 전 확인

package.json은 검증 보호 대상이다. 팩토리 테스트가 기본 및 CI 명령에 포함되는 변경을 별도 기준 변경으로 검토한다. 팩토리 파일을 포함한 상태에서 npm test, npm run test:implementation, npm run typecheck를 실행한다. GitHub의 Product tests와 implementation/protected-verification, 사람의 승인 상태를 확인한 뒤 병합한다.
