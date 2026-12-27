import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { loadWorkflow, summary, type FileSource, type Workflow } from './core'
import { questionFiles } from './questions'
import { withQuestions } from './turn'
import { draw } from './view'

const PANE = 'aidlc'
const PERIOD_MS = 3000
const READ_LIMIT = 4 * 1024 * 1024
const workflow = atom({ plugin: 'aidlc-view', key: 'workflow' } as const, null, { shape: 'workflow-2' })

// Missing files are ordinary here: most folders have no AI-DLC, and a record grows as it runs.
function source($: any): FileSource {
  return {
    read: async path => {
      try {
        const { size } = await $.fs.stat(path)
        // An audit log past one read keeps its newest part, which is what the pane shows.
        if (size <= READ_LIMIT) return await $.fs.read(path)
        return await $.fs.read(path, { offset: size - READ_LIMIT, length: READ_LIMIT })
      } catch {
        return null
      }
    },
    list: async dir => {
      try {
        return (await $.fs.list(dir)).map((entry: { name: string }) => entry.name)
      } catch {
        return []
      }
    },
  }
}

async function load($: any, root: string): Promise<Workflow | null> {
  const files = source($)
  const found = await loadWorkflow(files, root)
  if (!found) return null
  const modified = async (path: string): Promise<number | null> => {
    try {
      return (await $.fs.stat(path)).mtimeMs
    } catch {
      return null // removed since it was listed
    }
  }
  return withQuestions(found, await questionFiles(files, modified, root, found))
}

// A changed count is the same turn: one toast for each.
const turnKey = (w: Workflow | null): string =>
  w?.waiting ? `${w.intent}|${w.waiting.kind}|${w.waiting.stage}` : ''

async function refresh($: any, root: string): Promise<Workflow | null> {
  const next = await load($, root)
  const before = await read($, workflow)
  if (JSON.stringify(next) === JSON.stringify(before)) return next
  await update($, workflow, () => next)
  $.ui.status(next ? summary(next) : undefined)
  if (next?.waiting && turnKey(next) !== turnKey(before)) {
    $.ui.toast(`AI-DLC is waiting on you: ${next.waiting.text}`)
  }
  return next
}

export const register: Register = on => {
  let root = '.'

  on('session.start', async ($, e, next) => {
    root = e.cwd
    await $.command.register({ name: 'aidlc-pane', description: 'Show where the AI-DLC workflow stands' })
    if (await refresh($, root)) void $.ui.open({ id: PANE, title: 'AI-DLC' })
    $.clock.every(PERIOD_MS, () => {
      void refresh($, root).catch(error => $.ui.status(`AI-DLC view failed: ${String(error)}`))
    })
    return next(e)
  })

  on('command.run', { command: 'aidlc-pane' }, async $ => {
    const current = await refresh($, root)
    await $.ui.open({ id: PANE, title: 'AI-DLC' })
    return { text: current ? summary(current) : 'No AI-DLC workflow here. Run /aidlc to start one.' }
  })

  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    // A view that cannot refresh must never fail the tool call it follows.
    await refresh($, root).catch(error => $.ui.status(`AI-DLC view failed: ${String(error)}`))
    return ran
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const current = await read($, workflow)
    if (!current) return <elements.Text dimColor>No AI-DLC workflow here.</elements.Text>
    return draw(elements, current)
  })
}
