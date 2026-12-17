---
name: factory-publish
description: Use when explicitly asked to preview or publish a BugMap factory repair as a GitHub Draft PR with a linked issue label and comment. Excludes issue registration, fixes and review-only requests.
---

# GitHub 초안 게시

- [운영 문서](../../../docs/software-factory.md)의 review 입력과 [독립 리뷰](../factory-review/SKILL.md) 근거를 확인한다. 명시 요청한 이슈 한 건만 다룬다. 기본 실행은 publish 미리보기다. 접수·분류·수정·리뷰·기능 구현 요청을 게시 허가로 간주하지 않는다.
- 미리보기에서 대상 저장소, 이슈, 원격 브랜치, 기준과 후보 SHA, 공개 요약, 라벨과 댓글 범위를 확인한다. 사용자 요청이 일부 작업에 한정되면 묶음 게시를 실행하지 않는다. 토큰을 채팅으로 요청하거나 파일·로그에 기록하지 않는다.
- 사용자가 Draft PR과 라벨·댓글 게시를 허용한 경우에만 동일 입력에 publish --apply를 사용한다. 원격 브랜치가 없으면 별도 푸시 권한이 필요하다. 강제 푸시, 브랜치 재설정, PR 전환·병합, 이슈 종료는 수행하지 않는다.
- 오류 시 실패 지점과 확인된 원격 상태를 구분해 알린다. 응답이 불확실하면 기존 PR·라벨·댓글을 다시 조회한 후에만 재개한다. 동시에 같은 작업을 실행하지 않는다. 게시 후 PR 링크, 이슈 번호, 대상 SHA, 남은 CI 및 사람 승인 상태를 알리고 종료한다.
