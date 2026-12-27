import { assert, mockHost, mount, test } from 'orca/testing'
import { loadWorkflow } from './core.ts'
import { memorySource } from './fixture.ts'
import * as panel from './panel'

test('shows the waiting question and clears it when the worker posts', async () => {
  const workflow = (await loadWorkflow(memorySource('/p'), '/p'))!
  const view = (w: typeof workflow) => ({ workspaces: [{ id: 'a', name: 'main', isFocused: true, workflow: w, artifacts: [] }] })
  const host = mockHost({ requests: { 'aidlc.get': () => view(workflow) } })
  const ui = await mount(panel, { host })
  assert.ok(ui.find({ text: /How would you like to answer/ }))
  await ui.post('aidlc.changed', view({ ...workflow, waiting: null }))
  assert.ok(!ui.find({ text: /How would you like to answer/ }))
  assert.deepEqual(ui.errors, [])
  assert.deepEqual(ui.refusals, [])
  await ui.unmount()
})

test('says so when no workspace runs AI-DLC', async () => {
  const host = mockHost({ requests: { 'aidlc.get': () => ({ workspaces: [] }) } })
  const ui = await mount(panel, { host })
  assert.deepEqual(ui.errors, [])
  await ui.unmount()
})

test('opens the questions file from the waiting card', async () => {
  const workflow = (await loadWorkflow(memorySource('/p'), '/p'))!
  const path = 'aidlc/x/inception/practices-discovery/practices-discovery-questions.md'
  const file = { path, name: 'practices-discovery-questions.md', group: 'inception/practices-discovery', isQuestions: true, modified: 1, questions: { total: 3, open: 2 } }
  const asked: unknown[] = []
  const host = mockHost({
    requests: {
      'aidlc.get': () => ({ workspaces: [{ id: 'a', name: 'main', isFocused: true, workflow, artifacts: [file] }] }),
      'aidlc.open': input => (asked.push(input), { opened: true }),
    },
  })
  const ui = await mount(panel, { host })
  await ui.press({ text: 'Answer questions' })
  assert.deepEqual(asked, [{ workspaceId: 'a', path }])
  assert.deepEqual(ui.errors, [])
  await ui.unmount()
})

test('the Files tab lists files by plain name and opens one', async () => {
  const workflow = (await loadWorkflow(memorySource('/p'), '/p'))!
  const file = { path: 'aidlc/x/inception/practices-discovery/team-practices.md', name: 'team-practices.md', group: 'inception/practices-discovery', isQuestions: false, modified: 1 }
  const asked: unknown[] = []
  const host = mockHost({
    requests: {
      'aidlc.get': () => ({ workspaces: [{ id: 'a', name: 'main', isFocused: true, workflow, artifacts: [file] }] }),
      'aidlc.open': input => (asked.push(input), { opened: true }),
    },
  })
  const ui = await mount(panel, { host, persisted: { plugin: { tab: 'files' } } })
  await ui.press({ text: 'Team Practices' })
  assert.deepEqual(asked, [{ workspaceId: 'a', path: file.path }])
  assert.deepEqual(ui.errors, [])
  await ui.unmount()
})
