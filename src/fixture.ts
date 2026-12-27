// Trimmed copy of the file formats AI-DLC 2.12 writes, for tests and `plugin check`.
import type { FileSource } from './core.ts'

export const STATE = `# AI-DLC State Tracking
## Project Information
- **Project**: create a sample video
- **Scope**: classic
- **Active Agent**: aidlc-pipeline-deploy-agent
- **Worktree Path**:
## Stage Progress
### INITIALIZATION PHASE
- [x] workspace-scaffold — EXECUTE
### IDEATION PHASE
- [ ] intent-capture — SKIP
### INCEPTION PHASE
- [x] reverse-engineering — EXECUTE
- [-] practices-discovery — EXECUTE
- [ ] requirements-analysis — EXECUTE
## Current Status
- **Lifecycle Phase**: INCEPTION
- **Current Stage**: practices-discovery
- **Next Stage**: requirements-analysis
- **Status**: Running
- **Last Updated**: 2026-12-27T17:57:47Z
`

const block = (event: string, time: string, extra = ''): string =>
  `## E\n**Timestamp**: ${time}\n**Event**: ${event}\n${extra}\n---\n`

export const AUDIT =
  '# AI-DLC Audit Log\n\n' +
  block('STAGE_STARTED', '2026-12-27T17:57:47Z', '**Stage**: practices-discovery\n') +
  block('SENSOR_PASSED', '2026-12-27T17:58:00Z') +
  block(
    'DECISION_RECORDED',
    '2026-12-27T17:59:35Z',
    '**Stage**: practices-discovery\n**Decision**: How would you like to answer the questions?\n',
  )

export const ANSWERED = AUDIT + block('QUESTION_REPLIED', '2026-12-27T18:00:00Z')

export function memorySource(root: string, audit: string = AUDIT, state: string = STATE): FileSource {
  const record = `${root}/aidlc/spaces/default/intents/261227-sample-video`
  const files: Record<string, string> = {
    [`${root}/aidlc/active-space`]: 'default\n',
    [`${root}/aidlc/spaces/default/intents/active-intent`]: '261227-sample-video\n',
    [`${record}/aidlc-state.md`]: state,
    [`${record}/audit/host.md`]: audit,
  }
  return {
    read: async path => files[path] ?? null,
    list: async dir =>
      Object.keys(files)
        .filter(path => path.startsWith(`${dir}/`))
        .map(path => path.slice(dir.length + 1)),
  }
}
