// Which workspaces run AI-DLC, and where each stands.
import { listArtifacts } from './artifacts.ts'
import { loadWorkflow, type FileSource } from './core.ts'
import { withQuestions } from './turn.ts'
import type { Snapshot, WorkspaceView } from './protocol.ts'

export type Listed = { id: string; name: string; path: string; branch: string | null; hostId: string | null }
export type Focused = { workspaceId?: string; branch: string; displayName: string } | null

const shortBranch = (branch: string | null): string => (branch ?? '').replace(/^refs\/heads\//, '')

export function isFocused(listed: Listed, focused: Focused): boolean {
  if (!focused) return false
  const id = focused.workspaceId
  if (id) return listed.id === id || listed.id.endsWith(`::${id}`)
  return listed.name === focused.displayName && shortBranch(listed.branch) === shortBranch(focused.branch)
}

/** Local workspaces only: this worker cannot read an SSH or paired host's files. */
export async function scan(files: FileSource, listed: Listed[], focused: Focused): Promise<Snapshot> {
  const local = listed.filter(w => w.hostId === null || w.hostId === 'local')
  const views = await Promise.all(
    local.map(async (w): Promise<WorkspaceView[]> => {
      const workflow = await loadWorkflow(files, w.path)
      if (!workflow) return []
      const space = (await files.read(`${w.path}/aidlc/active-space`))?.trim() || 'default'
      const artifacts = await listArtifacts(w.path, space, workflow.intent)
      return [{ id: w.id, name: w.name, isFocused: isFocused(w, focused), workflow: withQuestions(workflow, artifacts), artifacts }]
    }),
  )
  return { workspaces: views.flat().toSorted((a, b) => Number(b.isFocused) - Number(a.isFocused)) }
}

export const waitKey = (view: WorkspaceView): string | null => {
  const waiting = view.workflow.waiting
  return waiting ? [view.id, view.workflow.intent, waiting.kind, waiting.stage].join('|') : null
}
