import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'
import { app, shell } from 'electron'
import type { Pin } from '../../shared/workspaceTools'

type StoredPin = Pin & { target: string }
type DesktopApp = { id: string; name: string; path: string }
const execute = promisify(execFile)
const maxPins = 24
let pendingWrite: Promise<unknown> = Promise.resolve()

function pinFile() {
  return join(app.getPath('userData'), 'pinned-actions.json')
}

function isStoredPin(pin: unknown): pin is StoredPin {
  return !!pin && typeof pin === 'object' && 'id' in pin && typeof pin.id === 'string'
    && 'name' in pin && typeof pin.name === 'string' && 'target' in pin && typeof pin.target === 'string'
    && 'kind' in pin && (pin.kind === 'file' || pin.kind === 'folder' || pin.kind === 'app' || pin.kind === 'routine')
}

async function readPins(): Promise<StoredPin[]> {
  const raw = await readFile(pinFile(), 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return '[]'
    throw error
  })
  const pins: unknown = JSON.parse(raw)
  if (!Array.isArray(pins) || !pins.every(isStoredPin)) throw new Error('Could not read pinned actions.')
  return pins.map((pin) => pin.kind === 'routine' && pin.target === 'focus-preview'
    ? { ...pin, target: 'focus-time', name: 'Focus Time' }
    : pin)
}

function publicPins(pins: StoredPin[]): Pin[] {
  return pins.map(({ id, kind, name }) => ({ id, kind, name }))
}

export async function listPins(): Promise<Pin[]> {
  return publicPins(await readPins())
}

function updatePins(update: (pins: StoredPin[]) => StoredPin[]): Promise<Pin[]> {
  const write = pendingWrite.then(async () => {
    const previous = await readPins()
    const pins = update(previous)
    if (pins !== previous) {
      const output = pinFile()
      const temporary = output + '.' + randomUUID()
      await mkdir(dirname(output), { recursive: true })
      try {
        await writeFile(temporary, JSON.stringify(pins), { mode: 0o600 })
        await rename(temporary, output)
      } finally {
        await rm(temporary, { force: true })
      }
    }
    return publicPins(pins)
  })
  pendingWrite = write.catch(() => undefined)
  return write
}

function addPin(pin: Omit<StoredPin, 'id'>): Promise<Pin[]> {
  return updatePins((pins) => {
    if (pins.some(({ kind, target }) => kind === pin.kind && target === pin.target)) return pins
    if (pins.length >= maxPins) throw new Error('Remove a pinned action before adding another.')
    return [...pins, { ...pin, id: randomUUID() }]
  })
}

export function pinLocation(kind: 'file' | 'folder', path: string) {
  return addPin({ kind, target: path, name: basename(path) || path })
}

export function pinRoutine() {
  return addPin({ kind: 'routine', target: 'focus-time', name: 'Focus Time' })
}

export function removePin(id: string) {
  return updatePins((pins) => pins.filter((pin) => pin.id !== id))
}

function desktopDirectories() {
  const home = app.getPath('home')
  const xdgHome = process.env.XDG_DATA_HOME || join(home, '.local/share')
  const xdgDirectories = (process.env.XDG_DATA_DIRS || '/usr/local/share:/usr/share').split(':')
  return [...new Set([
    xdgHome,
    ...xdgDirectories,
    join(home, '.local/share/flatpak/exports/share'),
    '/var/lib/flatpak/exports/share',
  ].filter(isAbsolute))].map((path) => join(path, 'applications'))
}

function describeApp(contents: string) {
  const entry = /^\[Desktop Entry\][ \t]*\r?\n([^]*?)(?=^\[|$(?![\s\S]))/m.exec(contents)?.[1]
  if (!entry) return null
  const value = (key: string) => new RegExp('^' + key + '=(.*)$', 'm').exec(entry)?.[1].trim()
  const name = value('Name')
  if (!name || value('Type') !== 'Application' || value('Hidden') === 'true' || value('NoDisplay') === 'true') return null
  return name
}

export async function listDesktopApps(): Promise<DesktopApp[]> {
  const entries = new Map<string, string>()
  for (const directory of desktopDirectories()) {
    const filenames = await readdir(directory).catch(() => [])
    for (const id of filenames) {
      if (id.endsWith('.desktop') && !entries.has(id)) entries.set(id, join(directory, id))
    }
  }
  const apps = await Promise.all(Array.from(entries, async ([id, path]) => {
    const contents = await readFile(path, 'utf8').catch(() => '')
    const name = describeApp(contents)
    return name ? { id, name, path } : null
  }))
  return apps.filter((item) => item !== null).sort((first, second) => first.name.localeCompare(second.name))
}

export async function pinApp(id: string) {
  const desktop = (await listDesktopApps()).find((candidate) => candidate.id === id)
  if (!desktop) throw new Error('This app is no longer available.')
  return addPin({ kind: 'app', target: desktop.id, name: desktop.name })
}

export async function launchPin(id: string) {
  const pin = (await readPins()).find((candidate) => candidate.id === id)
  if (!pin) throw new Error('This pinned action is no longer available.')
  if (pin.kind === 'app') {
    const desktop = (await listDesktopApps()).find((candidate) => candidate.id === pin.target)
    if (!desktop) throw new Error('This app is no longer installed.')
    await execute('gio', ['launch', desktop.path], { timeout: 5000 })
  } else if (pin.kind === 'file' || pin.kind === 'folder') {
    const error = await shell.openPath(pin.target)
    if (error) throw new Error('This pinned location could not be opened.')
  }
}
