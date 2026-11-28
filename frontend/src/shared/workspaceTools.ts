export const workspaceChannels = {
  chooseSearchFolder: 'jarvis:choose-search-folder',
  findFiles: 'jarvis:find-files',
  cancelSearch: 'jarvis:cancel-file-search',
  fileAction: 'jarvis:file-action',
  listPins: 'jarvis:list-pins',
  listApps: 'jarvis:list-pinnable-apps',
  addPin: 'jarvis:add-pin',
  removePin: 'jarvis:remove-pin',
  launchPin: 'jarvis:launch-pin',
  screenshotText: 'jarvis:screenshot-text',
  copyText: 'jarvis:copy-text',
} as const

export type FoundFile = { path: string; name: string; location: string; kind: 'file' | 'folder' }
export type FileSearch = { matches: FoundFile[]; limited: boolean }
export type FileAction = 'open' | 'reveal' | 'pin'
export type PinnableApp = { id: string; name: string }
export type Pin = { id: string; kind: 'file' | 'folder' | 'app' | 'routine'; name: string }
export type NewPin = { kind: 'file' | 'folder' | 'routine' } | { kind: 'app'; appId: string }
export type ImageSource = 'capture' | 'clipboard' | 'file'

export type WorkspaceTools = {
  chooseSearchFolder: () => Promise<string | null>
  findFiles: (query: string) => Promise<FileSearch>
  cancelSearch: () => Promise<void>
  fileAction: (action: FileAction, path: string) => Promise<Pin[] | undefined>
  listPins: () => Promise<Pin[]>
  listApps: () => Promise<PinnableApp[]>
  addPin: (pin: NewPin) => Promise<Pin[]>
  removePin: (id: string) => Promise<Pin[]>
  launchPin: (id: string) => Promise<void>
  screenshotText: (source: ImageSource) => Promise<string | null>
  copyText: (text: string) => Promise<void>
}
