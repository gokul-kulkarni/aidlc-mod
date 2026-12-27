// `orca plugin check` renders the panel once per scenario. `sample/` is a tiny AI-DLC record.
import { defineCheck } from 'orca/testing'

const workspaces = [{ id: 'r::sample', kind: 'folder', name: 'sample', path: 'sample', branch: null, hostId: 'local' }]

export default defineCheck({
  empty: { results: { 'workspace.list': { workspaces: [], truncated: false }, 'workspace.readContext': null } },
  waiting: {
    results: {
      'workspace.list': { workspaces, truncated: false },
      'workspace.readContext': { branch: '', displayName: 'sample', terminals: [] },
      'statusBar.update': { ok: true },
    },
  },
})
