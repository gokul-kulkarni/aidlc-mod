import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { memorySource } from './fixture.ts'
import { isFocused, scan } from './scan.ts'
import * as main from './worker'

const listed = { id: 'r::/p', name: 'main', path: '/p', branch: 'refs/heads/main', hostId: 'local' }

test('scan keeps local AI-DLC workspaces and marks the focused one', async () => {
  const remote = { ...listed, id: 'r::/s', hostId: 'ssh:x' }
  const none = { ...listed, id: 'r::/n', path: '/n' }
  const focused = { branch: 'main', displayName: 'main' }
  const { workspaces } = await scan(memorySource('/p'), [none, remote, listed], focused)
  assert.deepEqual(workspaces.map(w => [w.id, w.isFocused]), [['r::/p', true]])
})

test('a focused workspace id wins over a matching name', () => {
  assert.equal(isFocused(listed, { workspaceId: 'other', branch: 'main', displayName: 'main' }), false)
})

test('hides the status item when nothing runs AI-DLC', async () => {
  const updates: unknown[] = []
  const host = mockHost({
    results: {
      'workspace.list': { workspaces: [], truncated: false },
      'workspace.readContext': null,
      'statusBar.update': (params: unknown) => (updates.push(params), { ok: true }),
    },
  })
  const worker = await mountWorker(main, { host })
  assert.deepEqual(await worker.request('aidlc.get'), { workspaces: [] })
  assert.deepEqual(updates, [{ id: 'aidlc', visible: false }])
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})
