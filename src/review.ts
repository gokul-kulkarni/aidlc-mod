// Shared with the panel, which runs in a sandbox: nothing here may import Node.
import { title } from './core.ts'

/** `questions` is set for a questions file: how many it asks and how many are still blank. */
export type Artifact = {
  path: string
  name: string
  group: string
  isQuestions: boolean
  modified: number
  questions?: { total: number; open: number }
}

export function countQuestions(text: string): { total: number; open: number } {
  const answers = [...text.matchAll(/^\[Answer\]:[ \t]*(.*)$/gm)]
  return { total: answers.length, open: answers.filter(a => !a[1]!.trim()).length }
}

/** `requirements-analysis/requirements-analysis-questions.md` reads as "Questions". */
export function label({ name, group }: Artifact): string {
  const stage = group.split('/').pop() ?? ''
  const stem = name.replace(/\.md$/i, '')
  const short = stem.startsWith(`${stage}-`) ? stem.slice(stage.length + 1) : stem
  return short.includes('.') ? short : title(short)
}

export function groupLabel(group: string): string {
  if (group.startsWith('codekb')) return 'Codebase knowledge'
  return title(group.split('/').pop() || 'workflow')
}

/** Timestamp files are the engine's markers, nothing to read. */
export const isListed = (a: Artifact): boolean => !a.name.endsWith('-timestamp.md')

// Unanswered questions first; then documents to approve; answered questions and data files after.
const rank = (a: Artifact): number => {
  if (a.isQuestions) return a.questions?.open === 0 ? 2 : 0
  return a.name.endsWith('.md') ? 1 : 3
}

/** The files to read before answering: the waiting stage's, questions first. */
export function toReview(artifacts: Artifact[], stage: string): Artifact[] {
  const listed = artifacts.filter(isListed)
  const own = listed.filter(a => a.group === stage || a.group.endsWith(`/${stage}`))
  // Reverse engineering writes its results to the knowledge base, not its stage folder.
  const found = own.length === 0 && stage === 'reverse-engineering'
    ? listed.filter(a => a.group.startsWith('codekb'))
    : own
  return found.toSorted((a, b) => rank(a) - rank(b))
}

export const openQuestions = (artifacts: Artifact[], stage: string): number =>
  toReview(artifacts, stage).reduce((sum, a) => sum + (a.questions?.open ?? 0), 0)
