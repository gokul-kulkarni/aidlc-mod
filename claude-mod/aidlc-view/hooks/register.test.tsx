import { expect, test } from 'claude-code/testing'

const STATE = `- **Project**: sample video
- **Scope**: classic
### INCEPTION PHASE
- [x] reverse-engineering — EXECUTE
- [?] practices-discovery — EXECUTE
## Current Status
- **Lifecycle Phase**: INCEPTION
- **Current Stage**: practices-discovery
- **Status**: Running
`
const PANE = {
  plugin: 'aidlc-view',
  component: 'Pane',
  requestId: 'aidlc',
  props: { title: 'AI-DLC', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

const FILES: Record<string, string> = {
  'aidlc/active-space': 'default',
  'aidlc/spaces/default/intents/active-intent': 'demo',
  'aidlc/spaces/default/intents/demo/aidlc-state.md': STATE,
}
const QUESTIONS = 'aidlc/spaces/default/intents/demo/inception/user-stories/user-stories-questions.md'
const find = (path: string, files = FILES) => Object.entries(files).find(([name]) => path.endsWith(name))?.[1]

test('the pane shows the gate the workflow waits on', async ($, on) => {
  on('command.register', () => ({ value: { command: 'aidlc-pane' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('clock.every', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.stat', (_, e) => {
    const text = find(e.path)
    if (text === undefined) throw new Error('ENOENT')
    return { value: { kind: 'file', size: text.length, mtimeMs: 0, isLink: false } }
  })
  on('fs.read', (_, e) => ({ value: find(e.path)! }))
  on('fs.list', () => ({ value: [] }))

  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Waiting on you/ }))?.text).toMatch(/Practices Discovery/)
    await ui.unmount()
  }
})

test('saved answers stay the person’s turn until something is sent', async ($, on) => {
  const files: Record<string, string> = {
    ...FILES,
    'aidlc/spaces/default/intents/demo/aidlc-state.md': STATE.replace('[?] practices', '[x] practices').replace(
      '**Current Stage**: practices-discovery',
      '**Current Stage**: user-stories',
    ),
    [QUESTIONS]: '[Answer]: A\n',
  }
  on('command.register', () => ({ value: { command: 'aidlc-pane' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('clock.every', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.stat', (_, e) => {
    const text = find(e.path, files)
    if (text === undefined) throw new Error('ENOENT')
    return { value: { kind: 'file', size: text.length, mtimeMs: Date.parse('2026-12-27T10:00:00Z'), isLink: false } }
  })
  on('fs.read', (_, e) => ({ value: find(e.path, files)! }))
  on('fs.list', (_, e) => ({
    value: e.path?.endsWith('inception/user-stories')
      ? [{ name: 'user-stories-questions.md', kind: 'file', size: 1, mtimeMs: 0, isLink: false }]
      : [],
  }))

  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /Waiting on you/ }))?.text).toMatch(/done/)
  await ui.unmount()
})
