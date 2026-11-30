import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { weatherAttributionUrl } from '../shared/weather'
import { cricApiSignupUrl, cricApiTermsUrl, jolpicaTermsUrl } from '../shared/sports'
import { windowControlChannel } from '../shared/windowControls'
import { registerDesktopControls } from './desktop/registerDesktopControls'
import { registerFocusTimer } from './desktop/registerFocusTimer'
import { registerOpenCode } from './desktop/registerOpenCode'
import { registerSports } from './desktop/registerSports'
import { registerTerminalWorkspace } from './desktop/registerTerminalWorkspace'
import { registerWorkspaceTools } from './desktop/registerWorkspaceTools'

// Keep the existing Electron profile across the product rename.
if (!app.commandLine.hasSwitch('user-data-dir')) {
  const profile = join(app.getPath('appData'), 'Jarvis')
  mkdirSync(profile, { recursive: true, mode: 0o700 })
  app.setPath('userData', profile)
}

let commandCenter: BrowserWindow | null = null
let terminalWindow: BrowserWindow | null = null
let quitting = false

function createWindow(page: 'command-center' | 'terminal'): BrowserWindow {
  const terminal = page === 'terminal'
  const window = new BrowserWindow({
    title: terminal ? 'Limepane Terminal' : 'Limepane',
    width: 1100,
    height: 760,
    minWidth: 360,
    minHeight: 480,
    show: false,
    frame: false,
    icon: join(app.getAppPath(), 'assets', 'jarvis.png'),
    backgroundColor: terminal ? '#121719' : '#151515',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: !terminal,
    },
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (!terminal && [weatherAttributionUrl, cricApiSignupUrl, cricApiTermsUrl, jolpicaTermsUrl].includes(url)) {
      void shell.openExternal(url).catch((error: unknown) => {
        console.error('Could not open the provider link.', error)
      })
    }
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  if (terminal) window.on('page-title-updated', (event) => event.preventDefault())
  window.once('ready-to-show', () => {
    window.maximize()
    if (!terminal) window.setFullScreen(true)
    window.show()
  })

  const devUrl = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
  const rendererUrl = devUrl ? new URL(devUrl) : null
  if (rendererUrl && terminal) rendererUrl.hash = page
  const loading = rendererUrl
    ? window.loadURL(rendererUrl.href)
    : window.loadFile(join(__dirname, '../renderer/index.html'), terminal ? { hash: page } : undefined)
  void loading.catch((error: unknown) => {
    console.error(`Could not load the ${terminal ? 'terminal' : 'Command Center'}.`, error)
    if (terminal) window.destroy()
    else app.exit(1)
  })
  return window
}

function openCommandCenter() {
  if (commandCenter) return
  commandCenter = createWindow('command-center')
  commandCenter.once('closed', () => {
    commandCenter = null
    if (process.platform !== 'darwin' && !quitting) app.quit()
  })
}

function openTerminalWindow() {
  if (terminalWindow) {
    if (terminalWindow.isMinimized()) terminalWindow.restore()
    if (!terminalWindow.webContents.isLoadingMainFrame()) {
      terminalWindow.show()
      terminalWindow.focus()
    }
    return
  }

  const window = createWindow('terminal')
  terminalWindow = window
  window.on('close', (event) => {
    if (quitting) return
    event.preventDefault()
    window.hide()
  })
  window.once('closed', () => { terminalWindow = null })
}

void app.whenReady().then(() => {
  registerDesktopControls()
  registerFocusTimer(() => commandCenter)
  registerOpenCode((window) => window === commandCenter)
  registerSports((window) => window === commandCenter)
  registerTerminalWorkspace({ openWindow: openTerminalWindow, ownsWindow: (window) => window === terminalWindow })
  registerWorkspaceTools()
  ipcMain.on(windowControlChannel, (event, action: unknown) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window || !event.senderFrame || event.senderFrame !== event.sender.mainFrame) return

    if (action === 'minimize') window.minimize()
    if (action === 'toggle-fullscreen') window.setFullScreen(!window.isFullScreen())
    if (action === 'exit-fullscreen' && window.isFullScreen()) window.setFullScreen(false)
    if (action === 'close') window.close()
  })
  openCommandCenter()
  app.on('activate', openCommandCenter)
})

app.on('before-quit', () => { quitting = true })

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !quitting) app.quit()
})
