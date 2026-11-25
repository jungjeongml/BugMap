# Figma 독립 비평 · 2026-11-26

## 최초 검토 원문

> Directly opened all 17 current PNGs. Both many screens visually satisfy 4 full rows + legible fifth at y716–744; state treatments generally match. Important native readback findings: no retry reaction on either list error, no detail-row reactions, and nickname initial has no advance route, edit save (202:4629) and request-error retry (202:4722) bypass saving directly to saved 202:4723; all cancel reactions route to records default 202:3989 even when launched from posts or many, losing tab/state. Tapping selected tabs in many/empty/error/loading routes to default with no preserveScrollPosition. These are actual prototype reaction gaps against approved behavior (app integration can remain deferred). Checking approved inputs and map evidence now.

> Additional review: current design-system approval 2941b8e9-a987-426c-97ba-aa724c33e370 matches all 115 recorded files. Figma text uses Noto Sans KR, while approved 05 tokens/HTML use Pretendard; disclosed in change-log, zoom/reflow still unverified. Native readback stores nativeBridgeFileKey null, while node export repeats configured key; existing metadata documented, but fresh read-only channel join swzmgqkp succeeded and immediate get_document_info timed out, so no live replay or cloud verification. Files show 390×404 vertical clipped viewports, sixth and 12px end space. Full rows' arrows are present, but need note fifth/sixth rows are still unlinked and have no arrows on scroll. Verdict needs_revision for core reaction gaps despite strong 17-state visual coverage.

## 목록 제목 제거 재검토 원문

> Narrow 06/07 critique is ready so far. Opened native + web PNGs for both tabs’ default/many states. Figma actual export shows tabs y=264–312 and first row y=340 for all four; fifth row y=716 clipped at y=744 in both many states, sixth begins y=810, fixed bottom menu at y=744. Captures show no title and totals 16/4, 16/6 in many posts, 12/4 profile breakdown. Native PNG hashes match readback; all Figma/web lint manifest hashes match actual files, Figma issues 0 on 952 nodes and all web runs 0 issues/0 changed pixels. No new blockers. Browser/player and cloud sync remain open.

## 프로토타입 재검토 원문

> Rechecked new export (nodes 1fbf759d6c0194a657e34228f938de75bdbb651d07c852e8e00be4b137715319, readback c775a8d49634b54a90985b1b6fc1af5e078c6da71777511b6ed78e8a2a8c54e1): 0.7s loading→matching default now present for both lists, earlier finding resolved in raw properties. The saving path still unconditionally navigates to 202:4723; continue to distinguish records-origin success from posts/error origin.

글 탭에서 시작하는 저장 후 복귀는 공통 성공 프레임 시연의 한계로 보고서와 이슈에 명시했다. 선택 탭, 취소 시 위치 보존과 글 재시도는 플레이어에서 확인했다.
