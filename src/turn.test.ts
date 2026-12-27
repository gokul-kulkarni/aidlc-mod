import { assert, test } from 'orca/testing'
import { buildWorkflow, parseAudit } from './core.ts'
import { STATE } from './fixture.ts'
import { waitKey } from './scan.ts'
import { withQuestions } from './turn.ts'

const path = 'aidlc/spaces/default/intents/x/inception/practices-discovery/practices-discovery-questions.md'
const block = (event: string, time: string, extra = ''): string => `**Timestamp**: ${time}\n**Event**: ${event}\n${extra}\n---\n`
const WRITTEN = block('ARTIFACT_CREATED', '2026-12-27T10:00:00Z', `**File**: <project-dir>/${path}\n`)
const DONE = block('HUMAN_TURN', '2026-12-27T10:05:00Z')

const turn = (audit: string, modified: string, open = 0) => {
  const file = { path, name: 'practices-discovery-questions.md', group: 'inception/practices-discovery', isQuestions: true, modified: Date.parse(modified), questions: { total: 3, open } }
  return withQuestions(buildWorkflow('x', STATE, parseAudit(audit)), [file]).waiting
}

test('answers saved but not sent are still the person’s turn', () => {
  assert.match(turn(WRITTEN, '2026-12-27T10:02:00Z')!.text, /done/)
})

test('a message after the edit hands the turn to the agent', () => {
  assert.equal(turn(WRITTEN + DONE, '2026-12-27T10:02:00Z'), null)
})

test('answers the agent wrote itself do not wait', () => {
  assert.equal(turn(WRITTEN, '2026-12-27T10:00:00.400Z'), null)
})

test('saving another answer does not notify again', () => {
  const view = (text: string) => {
    const workflow = { ...buildWorkflow('x', STATE, []), waiting: { kind: 'question' as const, stage: 's', text } }
    return { id: 'a', name: 'a', isFocused: true, artifacts: [], workflow }
  }
  assert.equal(waitKey(view('3 questions to answer')), waitKey(view('2 questions to answer')))
})
