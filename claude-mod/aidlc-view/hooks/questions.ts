// The current stage's questions files, which the shared turn rule reads.
import type { FileSource, Workflow } from './core'
import { countQuestions, type Artifact } from './review'

export type Modified = (path: string) => Promise<number | null>

/** Stage folders: `<phase>/<stage>`, and `construction/<unit>/<stage>` when work is split by unit. */
async function stageFolders(files: FileSource, record: string, { phase, currentStage }: Workflow) {
  const own = `${phase}/${currentStage}`
  if (phase !== 'construction') return [own]
  const units = await files.list(`${record}/construction`)
  return [own, ...units.map(unit => `construction/${unit}/${currentStage}`)]
}

export async function questionFiles(
  files: FileSource,
  modified: Modified,
  root: string,
  workflow: Workflow,
): Promise<Artifact[]> {
  const space = (await files.read(`${root}/aidlc/active-space`))?.trim() || 'default'
  const record = `aidlc/spaces/${space}/intents/${workflow.intent}`
  const groups = await stageFolders(files, `${root}/${record}`, workflow)
  const found = await Promise.all(
    groups.map(async group => {
      const names = await files.list(`${root}/${record}/${group}`)
      return Promise.all(
        names
          .filter(name => name.endsWith('-questions.md'))
          .map(async (name): Promise<Artifact[]> => {
            const path = `${record}/${group}/${name}`
            const text = await files.read(`${root}/${path}`)
            const time = await modified(`${root}/${path}`)
            if (text === null || time === null) return []
            const questions = countQuestions(text)
            return [{ path, name, group, isQuestions: true, modified: time, questions }]
          }),
      )
    }),
  )
  return found.flat(2)
}
