import { isAbsolute } from 'node:path'
import { spawn, type IPty } from '@lydell/node-pty'
import { app, clipboard, dialog, ipcMain, type BrowserWindow } from 'electron'
import { maxTerminalSessions, terminalChannels, type TerminalEvent, type TerminalFolder, type TerminalGroupInput, type TerminalSize } from '../../shared/terminalWorkspace'
import { verifySender } from './registerDesktopControls'
import { readTerminalGroups, removeTerminalGroup, saveTerminalGroup, terminalFolder } from './terminalGroups'

type Session = { groupId: string; size: TerminalSize; shell?: IPty }
type WindowTerminals = { shells: Map<string, Session>; removingGroups: Set<string> }
const terminals = new WeakMap<BrowserWindow, WindowTerminals>()
const sessionId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

function closeShell(windowTerminals: WindowTerminals, id: string) {
  const shell = windowTerminals.shells.get(id)?.shell
  windowTerminals.shells.delete(id)
  shell?.resume()
  shell?.kill('SIGHUP')
}

function stateFor(window: BrowserWindow): WindowTerminals {
  const existing = terminals.get(window)
  if (existing) return existing

  const state: WindowTerminals = { shells: new Map(), removingGroups: new Set() }
  const closeAll = () => {
    for (const id of state.shells.keys()) closeShell(state, id)
  }
  window.once('closed', closeAll)
  window.webContents.on('render-process-gone', closeAll)
  window.webContents.on('did-start-navigation', ({ isMainFrame, isSameDocument }) => {
    if (isMainFrame && !isSameDocument) closeAll()
  })
  terminals.set(window, state)
  return state
}

function isSessionId(value: unknown): value is string {
  return typeof value === 'string' && sessionId.test(value)
}

function isSize(value: unknown): value is TerminalSize {
  if (!value || typeof value !== 'object' || !('cols' in value) || !('rows' in value)) return false
  const { cols, rows } = value
  return typeof cols === 'number' && Number.isInteger(cols) && cols >= 2 && cols <= 1024
    && typeof rows === 'number' && Number.isInteger(rows) && rows >= 1 && rows <= 512
}

function findSession(window: BrowserWindow, id: unknown) {
  return isSessionId(id) ? terminals.get(window)?.shells.get(id) : undefined
}

function isGroupId(value: unknown): value is string {
  return value === 'home' || isSessionId(value)
}

function isGroupInput(value: unknown): value is TerminalGroupInput {
  return !!value && typeof value === 'object' && (!('id' in value) || value.id === undefined || isGroupId(value.id))
    && 'name' in value && typeof value.name === 'string' && !!value.name.trim() && value.name.trim().length <= 80
    && 'path' in value && typeof value.path === 'string' && isAbsolute(value.path)
}

function send(window: BrowserWindow, event: TerminalEvent) {
  if (!window.isDestroyed() && !window.webContents.isDestroyed()) {
    window.webContents.send(terminalChannels.event, event)
  }
}

type TerminalWindowAccess = {
  openWindow: () => void
  ownsWindow: (window: BrowserWindow) => boolean
}

export function registerTerminalWorkspace({ openWindow, ownsWindow }: TerminalWindowAccess) {
  ipcMain.handle(terminalChannels.openWindow, (event) => {
    verifySender(event)
    openWindow()
  })

  const handle = (channel: string, action: (window: BrowserWindow, ...args: unknown[]) => unknown) => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      const window = verifySender(event)
      if (!ownsWindow(window)) throw new Error('Open the terminal window to use shell controls.')
      return action(window, ...args)
    })
  }
  const listen = (channel: string, action: (window: BrowserWindow, ...args: unknown[]) => void) => {
    ipcMain.on(channel, (event, ...args: unknown[]) => {
      try {
        const window = verifySender(event)
        if (ownsWindow(window)) action(window, ...args)
      } catch {
        // The terminal or renderer can close while input is still in transit.
      }
    })
  }

  handle(terminalChannels.listGroups, () => readTerminalGroups())
  handle(terminalChannels.saveGroup, (_window, group) => {
    if (!isGroupInput(group)) throw new Error('Choose a name and folder for this group.')
    return saveTerminalGroup({ ...group, name: group.name.trim() })
  })
  handle(terminalChannels.removeGroup, async (window, id) => {
    const state = stateFor(window)
    if (!isGroupId(id) || state.removingGroups.has(id)
      || Array.from(state.shells.values()).some((session) => session.groupId === id)) {
      throw new Error('Close this group’s terminals before removing it.')
    }
    state.removingGroups.add(id)
    try {
      return await removeTerminalGroup(id)
    } finally {
      state.removingGroups.delete(id)
    }
  })
  handle(terminalChannels.chooseFolder, async (window, initialPath) => {
    const { filePaths } = await dialog.showOpenDialog(window, {
      title: 'Choose the group’s start folder',
      defaultPath: typeof initialPath === 'string' && isAbsolute(initialPath) ? initialPath : app.getPath('home'),
      properties: ['openDirectory'],
    })
    return filePaths[0] ? terminalFolder(filePaths[0]) : null
  })

  handle(terminalChannels.start, async (window, id, groupId, size) => {
    if (!isSessionId(id) || !isGroupId(groupId) || !isSize(size)) throw new Error('Couldn’t start the terminal.')
    const state = stateFor(window)
    if (state.removingGroups.has(groupId)) throw new Error('That terminal group is being removed.')
    if (state.shells.has(id) || state.shells.size >= maxTerminalSessions) {
      throw new Error('Close a terminal before opening another.')
    }

    const session: Session = { groupId, size }
    state.shells.set(id, session)
    let folder: TerminalFolder
    let shell: IPty
    try {
      const group = (await readTerminalGroups()).find((candidate) => candidate.id === groupId)
      if (!group) throw new Error('This terminal group is no longer available.')
      folder = await terminalFolder(group.folder.path)
      if (state.shells.get(id) !== session) throw new Error('This terminal is no longer available.')
      const configuredShell = process.env.SHELL
      const executable = configuredShell && isAbsolute(configuredShell) ? configuredShell : '/bin/sh'
      shell = spawn(executable, [], {
        name: 'xterm-256color',
        cols: session.size.cols,
        rows: session.size.rows,
        cwd: folder.path,
        env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' },
      })
      session.shell = shell
    } catch (error) {
      if (state.shells.get(id) === session) state.shells.delete(id)
      throw error
    }
    shell.onData((data) => {
      if (state.shells.get(id) !== session) return
      // Keep PTY output behind xterm's parser when a command prints continuously.
      shell.pause()
      send(window, { id, type: 'output', data })
    })
    shell.onExit(({ exitCode }) => {
      if (state.shells.get(id) !== session) return
      state.shells.delete(id)
      send(window, { id, type: 'exit', code: exitCode })
    })
    return folder
  })

  listen(terminalChannels.write, (window, id, data, binary) => {
    if (typeof data === 'string' && data.length <= 1024 ** 2) {
      findSession(window, id)?.shell?.write(binary === true ? Buffer.from(data, 'latin1') : data)
    }
  })
  listen(terminalChannels.resize, (window, id, size) => {
    const session = findSession(window, id)
    if (!session || !isSize(size)) return
    session.size = size
    session.shell?.resize(size.cols, size.rows)
  })
  listen(terminalChannels.acknowledge, (window, id) => findSession(window, id)?.shell?.resume())
  handle(terminalChannels.close, (window, id) => {
    const state = terminals.get(window)
    if (state && isSessionId(id)) closeShell(state, id)
  })
  handle(terminalChannels.paste, () => clipboard.readText())
}
