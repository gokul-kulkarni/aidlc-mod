// FileSource over Node, caching by size and mtime so an unchanged audit log is not re-read.
import { readdir, readFile, stat } from 'node:fs/promises'
import type { FileSource } from './core.ts'

const MAX_BYTES = 8 * 1024 * 1024

export function nodeFiles(onError: (message: string) => void): FileSource {
  const cache = new Map<string, { stamp: string; text: string }>()
  const report = (path: string, error: unknown): void => {
    const code = (error as { code?: string }).code
    if (code !== 'ENOENT' && code !== 'ENOTDIR') onError(`cannot read ${path}: ${String(error)}`)
  }
  return {
    read: async path => {
      try {
        const info = await stat(path)
        if (!info.isFile() || info.size > MAX_BYTES) return null
        const stamp = `${info.size}:${info.mtimeMs}`
        const hit = cache.get(path)
        if (hit?.stamp === stamp) return hit.text
        const text = await readFile(path, 'utf8')
        cache.set(path, { stamp, text })
        return text
      } catch (error) {
        report(path, error)
        return null
      }
    },
    list: async dir => {
      try {
        return await readdir(dir)
      } catch (error) {
        report(dir, error)
        return []
      }
    },
  }
}
