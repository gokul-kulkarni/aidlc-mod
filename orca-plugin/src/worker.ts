// Watches every local workspace's AI-DLC record: feeds the panel, the status bar item and
// a notification when a workflow starts waiting on the person. Never writes; opens files on request.
import type { OrcaWorkerApi } from 'orca/worker'
import { summary, title, type FileSource } from './core.ts'
import { nodeFiles } from './files.ts'
import { openArtifact } from './open.ts'
import type { Snapshot } from './protocol.ts'
import { scan, waitKey } from './scan.ts'

const PERIOD_MS = 3000
let timer: ReturnType<typeof setInterval> | undefined

async function take(orca: OrcaWorkerApi, files: FileSource): Promise<Snapshot> {
  const [{ workspaces }, focused] = await Promise.all([
    orca.host.call('workspace.list', {}),
    orca.host.call('workspace.readContext'),
  ])
  return scan(files, workspaces, focused)
}

async function showStatus(orca: OrcaWorkerApi, snapshot: Snapshot): Promise<void> {
  const current = snapshot.workspaces.find(w => w.isFocused)
  if (!current) {
    await orca.host.call('statusBar.update', { id: 'aidlc', visible: false })
    return
  }
  const { workflow } = current
  await orca.host.call('statusBar.update', {
    id: 'aidlc',
    visible: true,
    text: summary(workflow).slice(0, 64),
    tone: workflow.waiting ? 'warning' : 'neutral',
    tooltip: (workflow.waiting?.text ?? workflow.project).slice(0, 256),
  })
}

async function notify(orca: OrcaWorkerApi, snapshot: Snapshot, seen: ReadonlySet<string>): Promise<void> {
  for (const view of snapshot.workspaces) {
    const key = waitKey(view)
    if (!key || seen.has(key)) continue
    await orca.host.call('notifications.show', {
      title: `AI-DLC is waiting: ${view.name}`,
      body: view.workflow.waiting?.text ?? title(view.workflow.currentStage),
    })
  }
}

export default function activate(orca: OrcaWorkerApi): void {
  const files = nodeFiles(message => console.error(message))
  let last: { json: string; seen: ReadonlySet<string> } | null = null
  let running: Promise<Snapshot> | null = null

  const tick = async (): Promise<Snapshot> => {
    const snapshot = await take(orca, files)
    const json = JSON.stringify(snapshot)
    if (json === last?.json) return snapshot
    // The first scan only records what is already waiting, so a restart stays quiet.
    const before = last?.seen
    const seen = new Set(snapshot.workspaces.flatMap(w => waitKey(w) ?? []))
    last = { json, seen }
    orca.panels.post('aidlc.changed', snapshot)
    await showStatus(orca, snapshot)
    if (before) await notify(orca, snapshot, before)
    return snapshot
  }
  // One scan at a time: a slow one is shared, not stacked.
  const refresh = (): Promise<Snapshot> => {
    running ??= tick().finally(() => {
      running = null
    })
    return running
  }
  const inBackground = (): void => {
    void refresh().catch(error => console.error(`AI-DLC scan failed: ${String(error)}`))
  }

  orca.panels.handle('aidlc.get', refresh)
  orca.panels.handle('aidlc.open', async input => openArtifact(orca, await refresh(), input))
  timer = setInterval(inBackground, PERIOD_MS)
  inBackground()
}

export function deactivate(): void {
  clearInterval(timer)
}
