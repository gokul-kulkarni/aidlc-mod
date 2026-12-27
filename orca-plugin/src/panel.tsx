import { atom, Callout, EmptyState, plugin, read, Select, set, Stack, type PanelContext } from 'orca'
import type { Snapshot } from './protocol.ts'
import { WorkflowView } from './view.tsx'

const snapshot = atom<Snapshot | null>(null)
const failure = atom<string | null>(null)
const picked = atom<string | null>(null)
const openFailure = atom<string | null>(null)

function open(workspaceId: string, path: string): void {
  set(openFailure, null)
  plugin
    .request('aidlc.open', { workspaceId, path })
    .catch(error => set(openFailure, String(error?.message ?? error)))
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(plugin.on('aidlc.changed', next => set(snapshot, next)))
  plugin
    .request('aidlc.get')
    .then(next => set(snapshot, next))
    .catch(error => set(failure, String(error?.message ?? error)))
}

export default function Panel() {
  const data = read(snapshot)
  const error = read(failure)
  if (!data) {
    if (error) return <Callout tone="danger" title="Could not read AI-DLC">{error}</Callout>
    return <EmptyState title="Reading AI-DLC..." icon="activity" />
  }
  const choice = read(picked)
  const shown = data.workspaces.find(w => w.id === choice) ?? data.workspaces[0]
  if (!shown) {
    return <EmptyState title="No AI-DLC workflow" description="Run /aidlc in a workspace to start one." icon="layers" />
  }
  return (
    <Stack gap="md">
      {data.workspaces.length > 1 && (
        <Select
          label="Workspace"
          labelHidden
          value={shown.id}
          options={data.workspaces.map(w => ({ value: w.id, label: `${w.workflow.waiting ? '● ' : ''}${w.name}` }))}
          onChange={id => set(picked, id)}
        />
      )}
      {read(openFailure) && (
        <Callout tone="danger" title="Could not open the file">{read(openFailure)}</Callout>
      )}
      <WorkflowView workflow={shown.workflow} artifacts={shown.artifacts} onOpen={path => open(shown.id, path)} />
    </Stack>
  )
}
