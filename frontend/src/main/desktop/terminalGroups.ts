import { randomUUID } from 'node:crypto'
import { mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { app } from 'electron'
import type { TerminalFolder, TerminalGroup, TerminalGroupInput } from '../../shared/terminalWorkspace'

let pendingWrite: Promise<unknown> = Promise.resolve()

function groupFile() {
  return join(app.getPath('userData'), 'terminal-groups.json')
}

function isFolder(value: unknown): value is TerminalFolder {
  return !!value && typeof value === 'object' && 'name' in value && typeof value.name === 'string'
    && 'path' in value && typeof value.path === 'string' && isAbsolute(value.path)
}

function isGroup(value: unknown): value is TerminalGroup {
  return !!value && typeof value === 'object' && 'id' in value && typeof value.id === 'string'
    && 'name' in value && typeof value.name === 'string' && !!value.name.trim()
    && 'folder' in value && isFolder(value.folder)
}

export async function readTerminalGroups(): Promise<TerminalGroup[]> {
  const path = groupFile()
  const raw = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (raw === null) return [{ id: 'home', name: 'Home', folder: { name: 'Home', path: app.getPath('home') } }]

  const groups: unknown = JSON.parse(raw)
  if (!Array.isArray(groups) || !groups.length || !groups.every(isGroup)
    || new Set(groups.map((group) => group.id)).size !== groups.length) {
    throw new Error('Couldn’t read terminal groups.')
  }
  return groups
}

export async function terminalFolder(path: string): Promise<TerminalFolder> {
  const resolved = await realpath(path)
  if (!(await stat(resolved)).isDirectory()) throw new Error('Choose a directory for this group.')
  return { name: resolved === app.getPath('home') ? 'Home' : basename(resolved) || resolved, path: resolved }
}

function updateGroups(update: (groups: TerminalGroup[]) => TerminalGroup[]): Promise<TerminalGroup[]> {
  const write = pendingWrite.then(async () => {
    const groups = update(await readTerminalGroups())
    const output = groupFile()
    const temporary = output + '.' + randomUUID()
    await mkdir(dirname(output), { recursive: true })
    try {
      await writeFile(temporary, JSON.stringify(groups), { mode: 0o600 })
      await rename(temporary, output)
    } finally {
      await rm(temporary, { force: true })
    }
    return groups
  })
  pendingWrite = write.catch(() => undefined)
  return write
}

export async function saveTerminalGroup({ id, name, path }: TerminalGroupInput): Promise<TerminalGroup[]> {
  const folder = await terminalFolder(path)
  return updateGroups((groups) => {
    if (id === undefined) return [...groups, { id: randomUUID(), name, folder }]
    if (!groups.some((group) => group.id === id)) throw new Error('This terminal group is no longer available.')
    return groups.map((group) => group.id === id ? { id, name, folder } : group)
  })
}

export function removeTerminalGroup(id: string): Promise<TerminalGroup[]> {
  return updateGroups((groups) => {
    const next = groups.filter((group) => group.id !== id)
    if (!next.length) throw new Error('Keep at least one terminal group.')
    return next
  })
}
