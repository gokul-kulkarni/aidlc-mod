// The panel <-> worker contract, declared once for both.
import type { Artifact } from './review.ts'
import type { Workflow } from './core.ts'

export type WorkspaceView = { id: string; name: string; isFocused: boolean; workflow: Workflow; artifacts: Artifact[] }
export type Snapshot = { workspaces: WorkspaceView[] }

declare module 'orca' {
  interface PluginRequests {
    'aidlc.get': { output: Snapshot }
    'aidlc.open': { input: { workspaceId: string; path: string }; output: { opened: true } }
  }
  interface PluginPanelEvents {
    'aidlc.changed': Snapshot
  }
}
