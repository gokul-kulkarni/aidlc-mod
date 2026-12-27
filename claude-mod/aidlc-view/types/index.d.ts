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

declare module 'claude-code' {
  interface PluginState {
    'aidlc-view': { workflow: Shaped<Workflow | null> }
  }
}
