export const maxTerminalSessions = 12

export const terminalChannels = {
  openWindow: 'jarvis:terminal-open-window',
  listGroups: 'jarvis:terminal-list-groups',
  saveGroup: 'jarvis:terminal-save-group',
  removeGroup: 'jarvis:terminal-remove-group',
  chooseFolder: 'jarvis:terminal-choose-folder',
  start: 'jarvis:terminal-start',
  write: 'jarvis:terminal-write',
  resize: 'jarvis:terminal-resize',
  acknowledge: 'jarvis:terminal-acknowledge',
  close: 'jarvis:terminal-close',
  paste: 'jarvis:terminal-paste',
  event: 'jarvis:terminal-event',
} as const

export type TerminalFolder = { name: string; path: string }
export type TerminalGroup = { id: string; name: string; folder: TerminalFolder }
export type TerminalGroupInput = { id?: string; name: string; path: string }
export type TerminalSize = { cols: number; rows: number }
export type TerminalEvent =
  | { id: string; type: 'output'; data: string }
  | { id: string; type: 'exit'; code: number }

export type TerminalWorkspaceApi = {
  openWindow: () => Promise<void>
  listGroups: () => Promise<TerminalGroup[]>
  saveGroup: (group: TerminalGroupInput) => Promise<TerminalGroup[]>
  removeGroup: (id: string) => Promise<TerminalGroup[]>
  chooseFolder: (initialPath?: string) => Promise<TerminalFolder | null>
  start: (id: string, groupId: string, size: TerminalSize) => Promise<TerminalFolder>
  write: (id: string, data: string, binary?: boolean) => void
  resize: (id: string, size: TerminalSize) => void
  acknowledge: (id: string) => void
  close: (id: string) => Promise<void>
  paste: () => Promise<string>
  subscribe: (id: string, listener: (event: TerminalEvent) => void) => () => void
}
