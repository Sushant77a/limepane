import { contextBridge, ipcRenderer } from 'electron'
import { desktopChannels, type DesktopControls } from '../shared/desktopControls'
import { focusTimerChannels, type FocusTimerApi, type FocusTimerState } from '../shared/focusTimer'
import { openCodeChannels, type OpenCodeApi } from '../shared/openCode'
import { sportsChannels, type SportsApi } from '../shared/sports'
import { terminalChannels, type TerminalEvent, type TerminalWorkspaceApi } from '../shared/terminalWorkspace'
import { windowControlChannel, type WindowControl } from '../shared/windowControls'
import { workspaceChannels, type WorkspaceTools } from '../shared/workspaceTools'

contextBridge.exposeInMainWorld('jarvisWindow', {
  control: (action: WindowControl) => ipcRenderer.send(windowControlChannel, action),
})

const desktop: DesktopControls = {
  pcStatus: () => ipcRenderer.invoke(desktopChannels.pcStatus),
  mediaStatus: () => ipcRenderer.invoke(desktopChannels.mediaStatus),
  mediaAction: (action) => ipcRenderer.invoke(desktopChannels.mediaAction, action),
}

contextBridge.exposeInMainWorld('jarvisDesktop', desktop)

const focusTimer: FocusTimerApi = {
  read: () => ipcRenderer.invoke(focusTimerChannels.read),
  apply: (action) => ipcRenderer.invoke(focusTimerChannels.apply, action),
  subscribe: (listener) => {
    const receive = (_event: Electron.IpcRendererEvent, state: FocusTimerState) => listener(state)
    ipcRenderer.on(focusTimerChannels.changed, receive)
    return () => { ipcRenderer.off(focusTimerChannels.changed, receive) }
  },
}
contextBridge.exposeInMainWorld('jarvisFocusTimer', focusTimer)

const openCode: OpenCodeApi = {
  ask: (prompt) => ipcRenderer.invoke(openCodeChannels.ask, prompt),
  stop: () => ipcRenderer.invoke(openCodeChannels.stop),
}

contextBridge.exposeInMainWorld('jarvisOpenCode', openCode)

const sports: SportsApi = {
  read: (sport) => ipcRenderer.invoke(sportsChannels.read, sport),
  saveCricketKey: (key) => ipcRenderer.invoke(sportsChannels.saveCricketKey, key),
}
contextBridge.exposeInMainWorld('jarvisSports', sports)

const workspace: WorkspaceTools = {
  chooseSearchFolder: () => ipcRenderer.invoke(workspaceChannels.chooseSearchFolder),
  findFiles: (query) => ipcRenderer.invoke(workspaceChannels.findFiles, query),
  cancelSearch: () => ipcRenderer.invoke(workspaceChannels.cancelSearch),
  fileAction: (action, path) => ipcRenderer.invoke(workspaceChannels.fileAction, action, path),
  listPins: () => ipcRenderer.invoke(workspaceChannels.listPins),
  listApps: () => ipcRenderer.invoke(workspaceChannels.listApps),
  addPin: (pin) => ipcRenderer.invoke(workspaceChannels.addPin, pin),
  removePin: (id) => ipcRenderer.invoke(workspaceChannels.removePin, id),
  launchPin: (id) => ipcRenderer.invoke(workspaceChannels.launchPin, id),
  screenshotText: (source) => ipcRenderer.invoke(workspaceChannels.screenshotText, source),
  copyText: (text) => ipcRenderer.invoke(workspaceChannels.copyText, text),
}

contextBridge.exposeInMainWorld('jarvisWorkspace', workspace)

const terminalListeners = new Map<string, (event: TerminalEvent) => void>()
ipcRenderer.on(terminalChannels.event, (_event, payload: TerminalEvent) => {
  terminalListeners.get(payload.id)?.(payload)
})

const terminalWorkspace: TerminalWorkspaceApi = {
  openWindow: () => ipcRenderer.invoke(terminalChannels.openWindow),
  listGroups: () => ipcRenderer.invoke(terminalChannels.listGroups),
  saveGroup: (group) => ipcRenderer.invoke(terminalChannels.saveGroup, group),
  removeGroup: (id) => ipcRenderer.invoke(terminalChannels.removeGroup, id),
  chooseFolder: (initialPath) => ipcRenderer.invoke(terminalChannels.chooseFolder, initialPath),
  start: (id, groupId, size) => ipcRenderer.invoke(terminalChannels.start, id, groupId, size),
  write: (id, data, binary) => ipcRenderer.send(terminalChannels.write, id, data, binary),
  resize: (id, size) => ipcRenderer.send(terminalChannels.resize, id, size),
  acknowledge: (id) => ipcRenderer.send(terminalChannels.acknowledge, id),
  close: (id) => ipcRenderer.invoke(terminalChannels.close, id),
  paste: () => ipcRenderer.invoke(terminalChannels.paste),
  subscribe: (id, listener) => {
    terminalListeners.set(id, listener)
    return () => { terminalListeners.delete(id) }
  },
}

contextBridge.exposeInMainWorld('jarvisTerminal', terminalWorkspace)
