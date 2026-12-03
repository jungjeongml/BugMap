# PRD 독립 비평 · 2026-11-26

## 최초 검토 원문

> Fresh PRD critique provisional verdict needs_revision. Important conflict: project PRD line 17 says detail is a connection target, but MY-02/MY-03 omit opening a selected item, and existing product PRD MAP-07 line 81 plus docs/screens/record-entry.md line 10 require an owner to reach location addition from 내 기록 for a locationless record. Add a testable list→own-record-detail/edit/location handoff and list→own-post-detail acceptance (destination designs can remain external), or state precisely how existing location-add entry remains reachable. Important MY-01: PRD line 9 says existing rules but omits AUTH-06/login refs and saving/success/failure beyond format/duplicate. Point to approved login nickname rules, specify initial current value, successful header update, cancel retains old value and request failure keeps draft/retry, with avoiding self-duplicate as applicable. Minor MY-03: test owned-only explicitly (include other author's post in fixture); split free/paid label and ADOPT-02 state if both proposals adopted. CLI check currentStage prd awaiting_approval, canApprove true, exit 1; no visual applicable.

## 반영

MY-01에 닉네임 입력 규칙과 편집의 성공·취소·실패 상태를 추가했다. MY-02와 MY-03에 상세 연결을 명시하고 MY-02의 위치 추가 경로를 명확히 했다. MY-03에는 본인 글만 대상으로 하는 조건과 분양 유형·상태 표시를 추가했다.

## 재검토 원문

> 독립 검토 현재 원본 해시 PRD e9b78926a15d5503d4a9b919ae94e9a863acc2f5ac8792aff1d571c0b69ada1a / CSV 3415512d85f9196c8e12d6a94c3644fc39bd6adaf4058308f49bdb40880f4b74. 판정 ready, 중요한 승인 차단 없음. MY-01~03에 사용자 요청을 모두 반영했고, 위치 없는 기록과 닉네임 오류 복구도 명시. 경미한 명확화: MY-02 '첫 진입에 ... 보인다'는 화면 높이 기준이 모호하므로 390×844 기본 글자에서 추가 전환·스크롤 없이 최근 기록 첫 행이 보이는지 후속 캡처로 점검할 것을 권장. MY-02에는 본인 기록만으로 집계/목록을 구성함을 테스트할 수 있고, 이는 PRD:5에 있는 목표. 읽기 전용 check는 PRD awaiting_approval/canApprove=true. 화면 캡처·실제 조작은 문서 단계 범위 밖.

후속 구조·와이어프레임에서 390×844 기본 글자 크기로 기록 첫 행의 초기 노출을 캡처로 확인하고 본인 기록만으로 집계하는 예시를 검수한다.
