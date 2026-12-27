// The documents a workflow has written: the intent's record and the space's code knowledge base.
// Symbolic links are skipped, so a listed path never leads outside the workspace.
import { readdir, readFile, stat } from 'node:fs/promises'
import { countQuestions, type Artifact } from './review.ts'


export const LIMIT = 200
const MAX_DEPTH = 5
const SHOWN = /\.(md|mdx|yaml|yml|json|mmd|html|svg|png|csv|txt)$/i
// The engine's own bookkeeping, not something a person reviews.
const HIDDEN = new Set(['audit', 'memory.md', 'aidlc-state.md', 'runtime-graph.json', 'project-description.json'])

async function walk(dir: string, depth: number): Promise<string[]> {
  if (depth > MAX_DEPTH) return []
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code !== 'ENOENT' && code !== 'ENOTDIR') console.error(`cannot list ${dir}: ${String(error)}`)
    return []
  }
  const found = await Promise.all(
    entries
      .filter(e => !e.name.startsWith('.') && !HIDDEN.has(e.name))
      .map(async e => {
        const path = `${dir}/${e.name}`
        if (e.isDirectory()) return walk(path, depth + 1)
        return e.isFile() && SHOWN.test(e.name) ? [path] : []
      }),
  )
  return found.flat()
}

async function describe(root: string, base: string, path: string): Promise<Artifact[]> {
  try {
    const { mtimeMs } = await stat(path)
    const parts = path.slice(base.length + 1).split('/')
    const name = parts.pop()!
    const isQuestions = name.endsWith('-questions.md')
    return [
      {
        path: path.slice(root.length + 1),
        name,
        group: parts.join('/'),
        isQuestions,
        modified: Math.round(mtimeMs),
        ...(isQuestions ? { questions: countQuestions(await readFile(path, 'utf8')) } : {}),
      },
    ]
  } catch {
    return [] // removed between listing and reading
  }
}

/** Newest first. `space` and `intent` are folder names `loadWorkflow` has already checked. */
export async function listArtifacts(root: string, space: string, intent: string): Promise<Artifact[]> {
  const home = `${root}/aidlc/spaces/${space}`
  const record = `${home}/intents/${intent}`
  const sources = [
    { base: record, dir: record },
    { base: home, dir: `${home}/codekb` },
  ]
  const lists = await Promise.all(
    sources.map(async ({ base, dir }) =>
      Promise.all((await walk(dir, 0)).map(path => describe(root, base, path))),
    ),
  )
  return lists
    .flat(2)
    .toSorted((a, b) => b.modified - a.modified)
    .slice(0, LIMIT)
}
