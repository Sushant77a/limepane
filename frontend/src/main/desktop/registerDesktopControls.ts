import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { desktopChannels } from '../../shared/desktopControls'
import { readMediaStatus, runMediaAction } from './mediaControls'
import { readPcStatus } from './pcStatus'

export function verifySender(event: IpcMainInvokeEvent) {
  const window = BrowserWindow.fromWebContents(event.sender)
  if (!window || !event.senderFrame
    || event.senderFrame !== event.sender.mainFrame) {
    throw new Error('Desktop controls are available in the Limepane window.')
  }
  return window
}

export function registerDesktopControls() {
  ipcMain.handle(desktopChannels.pcStatus, (event) => {
    verifySender(event)
    return readPcStatus()
  })
  ipcMain.handle(desktopChannels.mediaStatus, (event) => {
    verifySender(event)
    return readMediaStatus()
  })
  ipcMain.handle(desktopChannels.mediaAction, async (event, action: unknown) => {
    verifySender(event)
    try {
      return await runMediaAction(action)
    } catch {
      throw new Error('The desktop media control could not be applied.')
    }
  })
}
