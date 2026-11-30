import { app, ipcMain, type BrowserWindow } from 'electron'
import { maxOpenCodePromptLength, openCodeChannels, type OpenCodeReply } from '../../shared/openCode'
import { askOpenCode } from './openCode'
import { verifySender } from './registerDesktopControls'

export function registerOpenCode(ownsWindow: (window: BrowserWindow) => boolean) {
  let active: AbortController | undefined

  ipcMain.handle(openCodeChannels.ask, async (event, value: unknown): Promise<OpenCodeReply> => {
    if (!ownsWindow(verifySender(event))) throw new Error('OpenCode is available in the Command Center.')
    if (typeof value !== 'string' || !value.trim() || value.length > maxOpenCodePromptLength || value.includes('\0')) {
      return { status: 'error', message: `Enter a prompt of up to ${maxOpenCodePromptLength} characters.` }
    }
    if (active && !active.signal.aborted) return { status: 'error', message: 'An OpenCode reply is already in progress.' }

    const request = new AbortController()
    const abort = () => request.abort()
    active = request
    event.sender.once('destroyed', abort)
    event.sender.once('render-process-gone', abort)
    try {
      return await askOpenCode(app.getPath('home'), value.trim(), request.signal)
    } catch {
      return { status: 'error', message: 'Limepane couldn’t prepare an OpenCode session. Try again.' }
    } finally {
      event.sender.removeListener('destroyed', abort)
      event.sender.removeListener('render-process-gone', abort)
      if (active === request) active = undefined
    }
  })

  ipcMain.handle(openCodeChannels.stop, (event) => {
    if (!ownsWindow(verifySender(event))) throw new Error('OpenCode is available in the Command Center.')
    active?.abort()
  })

  app.on('before-quit', () => active?.abort())
}
