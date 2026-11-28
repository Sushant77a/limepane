import { opendir } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import type { FileSearch, FoundFile } from '../../shared/workspaceTools'

const resultLimit = 60
const ignoredDirectories = new Set(['node_modules', '__pycache__'])

export async function findFiles(root: string, query: string, signal: AbortSignal): Promise<FileSearch> {
  const terms = query.toLowerCase().split(/\s+/)
  const matches: FoundFile[] = []
  const folders = [root]

  for (let index = 0; index < folders.length; index++) {
    signal.throwIfAborted()
    const current = folders[index]
    const entries = await opendir(current).catch(() => null)
    if (!entries) continue

    try {
      for await (const entry of entries) {
        signal.throwIfAborted()
        if (entry.name.startsWith('.') || !(entry.isFile() || entry.isDirectory())) continue

        const path = join(current, entry.name)
        if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) folders.push(path)
        const name = entry.name.toLowerCase()
        if (!terms.every((term) => name.includes(term))) continue
        if (matches.length === resultLimit) return { matches, limited: true }

        matches.push({
          path,
          name: entry.name,
          location: relative(root, dirname(path)) || '.',
          kind: entry.isDirectory() ? 'folder' : 'file',
        })
      }
    } catch (error) {
      if (signal.aborted) throw error
      // A folder can disappear or become unreadable during a search.
    }
  }
  return { matches, limited: false }
}
