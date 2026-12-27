// Read-only model of an AI-DLC workspace, built from the files the engine writes.
// Pure apart from the injected FileSource, so the Orca plugin and the Claude mod share it.

export type FileSource = {
  /** File text, or null when it does not exist or cannot be read. */
  read: (path: string) => Promise<string | null>
  /** Names in a folder, or [] when it does not exist. */
  list: (dir: string) => Promise<string[]>
}

export type Mark = 'pending' | 'active' | 'gate' | 'revising' | 'done' | 'skipped'
export type Stage = { phase: string; slug: string; mark: Mark; isExecuted: boolean }
export type Phase = { name: string; done: number; total: number; stages: Stage[] }
export type AuditEvent = { event: string; time: string; fields: Record<string, string> }
export type Waiting = { kind: 'gate' | 'question'; stage: string; text: string }
export type Activity = { time: string; text: string }

export type Workflow = {
  intent: string
  project: string
  scope: string
  phase: string
  currentStage: string
  nextStage: string
  status: string
  agent: string
  updated: string
  phases: Phase[]
  done: number
  total: number
  waiting: Waiting | null
  activity: Activity[]
  sensors: { passed: number; failed: number }
  /** When the person last sent the agent anything. */
  personAt: string
  /** When the agent last wrote each questions file, by path within the workspace. */
  agentWrites: Record<string, string>
}

const MARKS: Record<string, Mark> = {
  ' ': 'pending',
  '-': 'active',
  '?': 'gate',
  R: 'revising',
  x: 'done',
  S: 'skipped',
}
const ACTIVITY_LIMIT = 8
const ASKS = new Set(['DECISION_RECORDED', 'QUESTION_ASKED', 'QUESTION_SHOWN', 'STAGE_AWAITING_APPROVAL'])
const ANSWERS = new Set([
  'HUMAN_TURN',
  'QUESTION_REPLIED',
  'QUESTION_ANSWERED',
  'GATE_APPROVED',
  'GATE_REJECTED',
  'STAGE_COMPLETED',
  'WORKFLOW_COMPLETED',
])
const NOTABLE = new Set([
  'STAGE_STARTED',
  'STAGE_COMPLETED',
  'STAGE_AWAITING_APPROVAL',
  'STAGE_REVISING',
  'GATE_APPROVED',
  'GATE_REJECTED',
  'QUESTION_REPLIED',
  'DECISION_RECORDED',
  'ARTIFACT_CREATED',
  'SUBAGENT_DISPATCHED',
  'SUBAGENT_COMPLETED',
  'SENSOR_FAILED',
  'PHASE_COMPLETED',
  'UNIT_STARTED',
  'UNIT_COMPLETED',
  'WORKFLOW_COMPLETED',
])

export const title = (slug: string): string =>
  slug
    .split(/[-_]/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')

const field = (markdown: string, name: string): string =>
  new RegExp(`^- \\*\\*${name}\\*\\*:[ \\t]*(.*)$`, 'm').exec(markdown)?.[1]?.trim() ?? ''

export function parseStages(markdown: string): Stage[] {
  let phase = ''
  return markdown.split(/\r?\n/).flatMap(line => {
    const heading = /^### (\w+) PHASE/.exec(line)
    if (heading) {
      phase = heading[1]!.toLowerCase()
      return []
    }
    const row = /^- \[(.)\] ([a-z0-9-]+)(?: \S+ (EXECUTE|SKIP))?/.exec(line)
    if (!row || !phase) return []
    const mark = MARKS[row[1]!] ?? 'pending'
    return [{ phase, slug: row[2]!, mark, isExecuted: row[3] !== 'SKIP' && mark !== 'skipped' }]
  })
}

export function parseAudit(markdown: string): AuditEvent[] {
  return markdown.split(/^---[ \t]*$/m).flatMap(block => {
    const fields = Object.fromEntries(
      [...block.matchAll(/^\*\*([^*]+)\*\*:[ \t]*(.*)$/gm)].map(m => [m[1]!, m[2]!.trim()]),
    )
    const event = fields['Event']
    return event ? [{ event, time: fields['Timestamp'] ?? '', fields }] : []
  })
}

function toPhases(stages: Stage[]): Phase[] {
  return [...new Set(stages.map(s => s.phase))].map(name => {
    const own = stages.filter(s => s.phase === name)
    const run = own.filter(s => s.isExecuted)
    return { name, done: run.filter(s => s.mark === 'done').length, total: run.length, stages: own }
  })
}

function findWaiting(stages: Stage[], events: AuditEvent[]): Waiting | null {
  const gate = stages.find(s => s.mark === 'gate')
  if (gate) return { kind: 'gate', stage: gate.slug, text: `Approve ${title(gate.slug)}?` }
  const lastAsk = events.findLastIndex(e => ASKS.has(e.event))
  const lastAnswer = events.findLastIndex(e => ANSWERS.has(e.event))
  if (lastAsk < 0 || lastAnswer > lastAsk) return null
  const ask = events[lastAsk]!
  const stage = ask.fields['Stage'] ?? ''
  const text = ask.fields['Decision'] ?? ask.fields['Question'] ?? `Reply needed for ${title(stage)}`
  return { kind: 'question', stage, text }
}

function describe(e: AuditEvent): string {
  const file = e.fields['File']?.split('/').pop()
  const agent = e.fields['Agent Type']?.replace(/^aidlc-/, '')
  const subject = file ?? agent ?? (e.fields['Stage'] ? title(e.fields['Stage']) : e.fields['Phase'])
  const what = title(e.event)
  return subject ? `${what}: ${subject}` : what
}

// The engine logs the agent's writes, never the person's edits in an editor.
function questionWrites(events: AuditEvent[]): Record<string, string> {
  return Object.fromEntries(
    events.flatMap(e => {
      const file = e.fields['File']
      if (!e.event.startsWith('ARTIFACT_') || !file?.endsWith('-questions.md')) return []
      return [[file.replace(/^<project-dir>\//, ''), e.time]]
    }),
  )
}

export function buildWorkflow(intent: string, state: string, events: AuditEvent[]): Workflow {
  const stages = parseStages(state)
  const phases = toPhases(stages)
  // Initialization is bootstrap; `aidlc --status` leaves it out of completion too.
  const counted = phases.filter(p => p.name !== 'initialization')
  return {
    intent,
    project: field(state, 'Project'),
    scope: field(state, 'Scope'),
    phase: field(state, 'Lifecycle Phase').toLowerCase(),
    currentStage: field(state, 'Current Stage'),
    nextStage: field(state, 'Next Stage'),
    status: field(state, 'Status'),
    agent: field(state, 'Active Agent').replace(/^aidlc-/, ''),
    updated: field(state, 'Last Updated'),
    phases,
    done: counted.reduce((sum, p) => sum + p.done, 0),
    total: counted.reduce((sum, p) => sum + p.total, 0),
    waiting: findWaiting(stages, events),
    personAt: events.findLast(e => e.event === 'HUMAN_TURN')?.time ?? '',
    agentWrites: questionWrites(events),
    activity: events
      .filter(e => NOTABLE.has(e.event) && e.fields['Agent Type'] !== 'unknown')
      .slice(-ACTIVITY_LIMIT)
      .reverse()
      .map(e => ({ time: e.time, text: describe(e) })),
    sensors: {
      passed: events.filter(e => e.event === 'SENSOR_PASSED').length,
      failed: events.filter(e => e.event === 'SENSOR_FAILED').length,
    },
  }
}

/** The active intent's workflow under `root`, or null when AI-DLC has none there. */
export async function loadWorkflow(files: FileSource, root: string): Promise<Workflow | null> {
  const base = `${root}/aidlc`
  const space = (await files.read(`${base}/active-space`))?.trim() || 'default'
  const intents = `${base}/spaces/${space}/intents`
  const intent = (await files.read(`${intents}/active-intent`))?.trim()
  // The cursor files name folders: refuse anything that would leave the workspace.
  if (!intent || [space, intent].some(name => /[\\/]|^\.\.?$/.test(name))) return null
  const state = await files.read(`${intents}/${intent}/aidlc-state.md`)
  if (state === null) return null
  const shards = (await files.list(`${intents}/${intent}/audit`)).filter(n => n.endsWith('.md'))
  const texts = await Promise.all(shards.map(n => files.read(`${intents}/${intent}/audit/${n}`)))
  const events = texts
    .flatMap(text => parseAudit(text ?? ''))
    .toSorted((a, b) => a.time.localeCompare(b.time))
  return buildWorkflow(intent, state, events)
}

export function summary(w: Workflow): string {
  if (w.status === 'Completed') return `AI-DLC: complete ${w.done}/${w.total}`
  const flag = w.waiting ? ' · waiting on you' : ''
  return `AI-DLC: ${title(w.currentStage)} ${w.done}/${w.total}${flag}`
}
