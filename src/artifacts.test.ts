import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { listArtifacts } from './artifacts.ts'
import { countQuestions, groupLabel, label, toReview } from './review.ts'
import * as main from './worker'

test('lists documents with questions first for review, without engine bookkeeping', async () => {
  const found = await listArtifacts(fileURLToPath(new URL('../sample', import.meta.url)), 'default', '261227-sample-video')
  assert.deepEqual(found.map(a => a.name).toSorted(), ['evidence.md', 'practices-discovery-questions.md'])
  assert.equal(toReview(found, 'practices-discovery')[0]!.isQuestions, true)
  assert.equal(toReview(found, 'user-stories').length, 0)
})

test('refuses to open a path the scan did not list', async () => {
  const opened: unknown[] = []
  const host = mockHost({
    results: {
      'workspace.list': { workspaces: [], truncated: false },
      'workspace.readContext': null,
      'statusBar.update': { ok: true },
      'editor.open': (p: unknown) => (opened.push(p), { opened: true }),
    },
  })
  const worker = await mountWorker(main, { host })
  await assert.rejects(worker.request('aidlc.open', { workspaceId: 'x', path: '../../etc/passwd' }))
  assert.deepEqual(opened, [])
  await worker.deactivate()
})

test('nothing the panel loads imports Node', async () => {
  const seen = new Set<string>()
  const visit = async (file: string): Promise<void> => {
    if (seen.has(file)) return
    seen.add(file)
    const text = await readFile(new URL(file, import.meta.url), 'utf8')
    // `import type` is erased when Orca transpiles, so it loads nothing.
    for (const [, from] of text.matchAll(/^import (?!type )[^;]*?from '([^']+)'/gm)) {
      assert.ok(!from!.startsWith('node:'), `${file} imports ${from}`)
      if (from!.startsWith('./')) await visit(from!.slice(2))
    }
  }
  await visit('panel.tsx')
  assert.ok(seen.has('review.ts'))
})

test('counts blank answers and reads file names plainly', () => {
  assert.deepEqual(countQuestions('[Answer]: A\n[Answer]:\n[Answer]:  \n'), { total: 3, open: 2 })
  const file = { path: '', name: 'practices-discovery-questions.md', group: 'inception/practices-discovery', isQuestions: true, modified: 0 }
  assert.equal(label(file), 'Questions')
  assert.equal(groupLabel(file.group), 'Practices Discovery')
})

test('an approval leads with the document once the questions are answered', () => {
  const file = { path: '', group: 'inception/requirements-analysis', modified: 0 }
  const answered = { ...file, name: 'requirements-analysis-questions.md', isQuestions: true, questions: { total: 6, open: 0 } }
  const trace = { ...file, name: 'traceability.json', isQuestions: false }
  const doc = { ...file, name: 'requirements.md', isQuestions: false }
  const order = toReview([trace, answered, doc], 'requirements-analysis').map(a => a.name)
  assert.deepEqual(order, ['requirements.md', 'requirements-analysis-questions.md', 'traceability.json'])
})
