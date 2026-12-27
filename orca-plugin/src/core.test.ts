import { assert, test } from 'orca/testing'
import { loadWorkflow, parseStages, summary } from './core.ts'
import { ANSWERED, AUDIT, memorySource, STATE } from './fixture.ts'

test('reads phases, progress and the current stage', async () => {
  const w = (await loadWorkflow(memorySource('/p'), '/p'))!
  assert.equal(w.currentStage, 'practices-discovery')
  assert.equal(w.agent, 'pipeline-deploy-agent')
  assert.deepEqual([w.done, w.total], [1, 3])
  assert.equal(w.sensors.passed, 1)
})

test('an unanswered question waits on the person until replied', async () => {
  const asked = (await loadWorkflow(memorySource('/p', AUDIT), '/p'))!
  assert.equal(asked.waiting?.kind, 'question')
  assert.equal(summary(asked), 'AI-DLC: Practices Discovery 1/3 · waiting on you')
  const replied = (await loadWorkflow(memorySource('/p', ANSWERED), '/p'))!
  assert.equal(replied.waiting, null)
})

test('an open gate waits on the person', async () => {
  const state = STATE.replace('[-] practices', '[?] practices')
  const w = (await loadWorkflow(memorySource('/p', ANSWERED, state), '/p'))!
  assert.equal(w.waiting?.kind, 'gate')
})

test('a workspace without AI-DLC is null', async () => {
  assert.equal(await loadWorkflow(memorySource('/p'), '/elsewhere'), null)
})

test('an intent cursor that would leave the workspace is refused', async () => {
  const source = memorySource('/p')
  const hostile = {
    ...source,
    read: async (path: string) => (path.endsWith('active-intent') ? '../../x' : source.read(path)),
  }
  assert.equal(await loadWorkflow(hostile, '/p'), null)
})

test('an empty or unfamiliar state file yields no stages', () => {
  assert.deepEqual(parseStages('nothing here'), [])
})
