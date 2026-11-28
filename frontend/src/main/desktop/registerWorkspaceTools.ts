import { lstat, realpath } from 'node:fs/promises'
import { isAbsolute, relative, sep } from 'node:path'
import { app, clipboard, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { workspaceChannels, type FoundFile } from '../../shared/workspaceTools'
import { findFiles } from './fileFinder'
import { launchPin, listDesktopApps, listPins, pinApp, pinLocation, pinRoutine, removePin } from './pinnedActions'
import { screenshotText } from './screenshotText'
import { verifySender } from './registerDesktopControls'

type SearchSession = {
  root: string
  results: Map<string, FoundFile>
  pending?: AbortController
}

const sessions = new WeakMap<BrowserWindow, SearchSession>()

function searchSession(window: BrowserWindow): SearchSession {
  const existing = sessions.get(window)
  if (existing) return existing
  const session: SearchSession = { root: app.getPath('home'), results: new Map() }
  sessions.set(window, session)
  window.once('closed', () => session.pending?.abort())
  return session
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= 255
}

async function checkFoundFile(session: SearchSession, file: FoundFile) {
  const [root, path, stats] = await Promise.all([realpath(session.root), realpath(file.path), lstat(file.path)])
  const fromRoot = relative(root, path)
  if (fromRoot === '..' || fromRoot.startsWith('..' + sep) || isAbsolute(fromRoot)
    || !(file.kind === 'file' ? stats.isFile() : stats.isDirectory())) {
    throw new Error('This result has changed. Search again to refresh it.')
  }
  return path
}

export function registerWorkspaceTools() {
  const handle = (channel: string, action: (window: BrowserWindow, ...args: unknown[]) => unknown) => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => action(verifySender(event), ...args))
  }

  handle(workspaceChannels.chooseSearchFolder, async (window) => {
    const session = searchSession(window)
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: 'Choose a folder to search',
      defaultPath: session.root,
      properties: ['openDirectory'],
    })
    if (!filePaths[0]) return null
    const root = await realpath(filePaths[0])
    if (root === session.root) return root
    session.pending?.abort()
    session.root = root
    session.results.clear()
    return session.root
  })

  handle(workspaceChannels.findFiles, async (window, input) => {
    const session = searchSession(window)
    session.pending?.abort()
    session.results.clear()
    const query = typeof input === 'string' ? input.trim() : ''
    if (query.length < 2 || query.length > 120) return { matches: [], limited: false }

    const pending = new AbortController()
    session.pending = pending
    try {
      const result = await findFiles(session.root, query, pending.signal)
      if (!pending.signal.aborted) {
        session.results = new Map(result.matches.map((file) => [file.path, file]))
      }
      return result
    } catch (error) {
      if (pending.signal.aborted) return { matches: [], limited: false }
      throw error
    } finally {
      if (session.pending === pending) session.pending = undefined
    }
  })

  handle(workspaceChannels.cancelSearch, (window) => {
    const session = searchSession(window)
    session.pending?.abort()
  })

  handle(workspaceChannels.fileAction, async (window, action, path) => {
    const session = searchSession(window)
    const file = typeof path === 'string' && session.results.get(path)
    if (!file) throw new Error('Search again to refresh this result.')
    const target = await checkFoundFile(session, file)
    if (action === 'pin') return pinLocation(file.kind, target)
    if (action === 'reveal') {
      shell.showItemInFolder(target)
      return
    }
    if (action !== 'open') throw new Error('Unknown file action.')
    if (await shell.openPath(target)) throw new Error('Couldn’t open this result.')
  })

  handle(workspaceChannels.listPins, () => listPins())
  handle(workspaceChannels.listApps, async () => (await listDesktopApps()).map(({ id, name }) => ({ id, name })))
  handle(workspaceChannels.addPin, async (window, pin) => {
    if (!pin || typeof pin !== 'object' || !('kind' in pin)) throw new Error('Choose an action to pin.')
    if (pin.kind === 'routine') return pinRoutine()
    if (pin.kind === 'app' && 'appId' in pin && validId(pin.appId)) return pinApp(pin.appId)
    if (pin.kind !== 'file' && pin.kind !== 'folder') throw new Error('Choose an action to pin.')

    const { filePaths } = await dialog.showOpenDialog(window, {
      title: pin.kind === 'file' ? 'Choose a file to pin' : 'Choose a folder to pin',
      properties: [pin.kind === 'file' ? 'openFile' : 'openDirectory'],
    })
    return filePaths[0] ? pinLocation(pin.kind, filePaths[0]) : listPins()
  })
  handle(workspaceChannels.removePin, (_window, id) => {
    if (!validId(id)) throw new Error('Choose an action to remove.')
    return removePin(id)
  })
  handle(workspaceChannels.launchPin, (_window, id) => {
    if (!validId(id)) throw new Error('Choose an action to run.')
    return launchPin(id)
  })

  handle(workspaceChannels.screenshotText, (window, source) => {
    if (source !== 'capture' && source !== 'clipboard' && source !== 'file') throw new Error('Choose an image source.')
    return screenshotText(window, source)
  })
  handle(workspaceChannels.copyText, (_window, text) => {
    if (typeof text !== 'string' || text.length > 250000) throw new Error('Couldn’t copy this text.')
    return clipboard.writeText(text)
  })
}
