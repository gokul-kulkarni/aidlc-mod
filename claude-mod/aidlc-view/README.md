# aidlc-view

A Claude Code mod that shows where the AWS AI-DLC workflow in the current folder stands: a pane
with phases, stages, sensors and recent activity, a status line, and a toast when AI-DLC starts
waiting on you. Open the pane with `/aidlc-pane`. It only reads files under `aidlc/`.

`hooks/core.ts`, `review.ts` and `turn.ts` are copied from `src/` at the repository root; edit them there.
