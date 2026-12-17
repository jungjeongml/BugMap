# 커뮤니티 디자인 하네스 공개본

공개 저장소용으로 Figma 브리지의 연결 코드를 설정과 작업 기록에서 제거했다. Figma 설계 링크, 정적 캡처, 화면 매핑, 개발 인계 범위는 승인된 원본을 바탕으로 제공한다. Figma에 연결할 때는 데스크톱 플러그인에 현재 표시되는 연결을 사용한다.

[정식 인계서](08-handoff/HANDOFF.md)는 로컬 승인본을 생성할 당시의 기록이다. [매니페스트](08-handoff/manifest.json)와 기존 승인 및 검토 기록도 그 버전에 대한 이력이다. 연결 코드를 제거한 공개본은 입력 해시가 달라져 하네스의 최초 승인 단계부터 사람 재승인이 필요하다. 공개본의 Figma 자동 검사 결과는 따로 갱신했다. [현재 Figma 검사](07-validation/figma-lint.json)

공개본을 공식 승인 입력으로 사용하려면 로컬에서 `node tools/design-harness/bin/design-harness check --project bugmap-community-harness --json`을 실행해 현재 단계를 확인한다. 필요한 사람 승인과 정적 검사를 완료한 뒤 `handoff --force`로 공개본의 인계서를 다시 생성한다.
