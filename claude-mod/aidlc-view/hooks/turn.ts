// Whose turn it is, judged from the questions files. Shared with the Claude mod.
import type { Workflow } from './core.ts'
import { openQuestions, toReview, type Artifact } from './review.ts'

// Audit times are whole seconds, logged just after the write they record.
const SAME_WRITE_MS = 2000

/** The person edited this questions file and has sent the agent nothing since. */
const isUnsent = (file: Artifact, { agentWrites, personAt }: Workflow): boolean =>
  file.isQuestions &&
  file.modified > (Date.parse(agentWrites[file.path] ?? '') || 0) + SAME_WRITE_MS &&
  file.modified > (Date.parse(personAt) || 0)

function questionText(workflow: Workflow, artifacts: Artifact[]): string | null {
  const stage = workflow.currentStage
  const open = openQuestions(artifacts, stage)
  if (open > 0) return `${open} ${open === 1 ? 'question' : 'questions'} to answer`
  const unsent = toReview(artifacts, stage).some(file => isUnsent(file, workflow))
  return unsent ? 'Answers saved. Tell the agent “done”.' : null
}

/** A questions file can leave it the person's turn when the audit log records no question. */
export function withQuestions(workflow: Workflow, artifacts: Artifact[]): Workflow {
  if (workflow.waiting || workflow.status === 'Completed') return workflow
  const text = questionText(workflow, artifacts)
  return text ? { ...workflow, waiting: { kind: 'question', stage: workflow.currentStage, text } } : workflow
}
