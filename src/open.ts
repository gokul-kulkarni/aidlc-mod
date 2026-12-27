// Opening is limited to files the latest scan listed: the panel cannot name an arbitrary path.
import type { OrcaWorkerApi } from 'orca/worker'
import type { Snapshot } from './protocol.ts'

export async function openArtifact(
  orca: OrcaWorkerApi,
  snapshot: Snapshot,
  { workspaceId, path }: { workspaceId: string; path: string },
): Promise<{ opened: true }> {
  const view = snapshot.workspaces.find(w => w.id === workspaceId)
  if (!view?.artifacts.some(a => a.path === path)) throw new Error(`${path} is no longer an AI-DLC artifact`)
  if (!view.isFocused) await orca.host.call('workspace.open', { workspaceId })
  return orca.host.call('editor.open', { workspaceId, path })
}
