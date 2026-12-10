# Implementation gate plan

1. Extend the design-harness CLI with a per-task implementation request, explicit local approval, and read-only implementation check. Bind approval to the task scope, approved handoff, channel, file, page, and observed frame revisions. Require a fresh observation after approval. Cover missing, stale, changed, and valid inputs in isolated CLI fixtures.
2. Replace the saved-capture fallback in the implementation instructions with a mandatory stop. Document which evidence the agent can record and which command the user must run.
3. Add a per-feature repair context outside the approved design artifacts. Record the My Page connection failure, affected code, evidence limits, and resumption steps without modifying product code.
