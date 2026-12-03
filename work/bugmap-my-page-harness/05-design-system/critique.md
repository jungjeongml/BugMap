# 디자인 시스템 독립 비평 · 2026-11-26

## 최초 검토 원문

> Fresh visual check: 18 stage-05 PNGs all opened. Needs revision: MY-02 requires representative photo and product says photos mandatory (1–3); approved wireframe depicts a photo for the 3rd ‘이름 모름’ locationless record. Stage 05 uses generic photo-missing icon for this row in default, many, long-name and saved, visually conflating missing name/location with missing photograph. Add a sourced specimen photo for the ‘이름 모름’ record (name can remain unknown) and ideally fifth peek too. Second important source-of-truth risk: build.mjs renders wireframe .text/hardcoded labels and consumes copy.json solely for long-nickname-fixture (rg strings), so future wording fixes in design contract can drift silently from SVG/PNG. Make rendered wording use the stage 05 copy or check parity. No visual crop/flow blocker beyond photo gap. Details coming.

> Additional stage-05 issue per docs/design-harness.md: semantic spacing/corner tokens should be defined. tokens.layout includes dimensions/rowGap but no radius roles, and build hardcodes 12/14/16/18 radii and 20px edge spacing. docs/DESIGN.md requires documenting local deviations, so document compact dark-list radii/spacing and small pencil/other icon variants as local, reusable tokens. Separately: copy.json represents only min-length invalid, while existing src/features/auth/nickname/NicknameScreen.tsx has 12자 이하 and 한 줄 error; capture can stay one per approved states, but contract should specify reusable copy for the other invalid inputs. Current checks read-only passed upstream, stage 05 awaiting_approval; all 18 report PNG/SVG hashes and source match.

## 반영

두 기록에 출처와 라이선스가 있는 대표 사진을 적용했다. 문구 원본과 와이어프레임 문구의 일치 검사, 기존 닉네임 형식 오류 문구, 간격과 모서리 토큰을 추가했다. 18개 캡처를 다시 생성했다.

## 재검토 원문

> Current verdict `ready` for stage 05. The previously noted count token discrepancy was corrected in the current read: `components.json` and generated `DESIGN.md` now specify 14px `fontSizes.tab`, matching unchanged captures. `check` now reports `awaiting_approval`, `canApprove: true`, with the approval requirement as sole issue. I directly opened all 18 PNGs. The only minor visual observation is the dragonfly camouflaged among leaves at thumbnail scale, with the visible `왕잠자리` label maintaining identification. Wider Unicode nickname rendering, dynamic type, scroll and interactive flows remain unverified.

## 목록 제목 제거 재검토 원문

> 05 narrow read-only critique verdict ready. Directly opened own 04 and 05 PNGs for both tabs default/many (8 PNGs). 05 shows no repeated list title, profile counts 관찰 12건·채집 4건 and tab counts 내 기록 16건 / 내 커뮤니티 글 4건 (6건 in many-posts), four complete rows and fifth title in both many states. Render geometry agrees with approved 04: y312 tab bottom / y340 first row = 28px for all four, y716 fifth row / y744 clip = 28px for both many. Current 04 wireframes hash 055104c48b79e3aba927c8baa3b609952add2a26f8509cfd913fe5202a9be0e1 matches 05 report source and 04 report/approval; 05 render report SHA 59f73f3c55c7a45507a521b5551848232dd354a8953247b825c8c44165133222; all 18 current 05 PNG/SVG pairs match report and all 04 report files match, 04 JSON/PNG hashes match latest 04 approval. `check` confirms 04 passed, 05 needs_revision/canApprove true solely due prior approval mismatch. No defect or correction within scope. Static only, actual scrolling and later Figma/web not verified.
