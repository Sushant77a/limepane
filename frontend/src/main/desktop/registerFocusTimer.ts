import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app, ipcMain, Notification, powerMonitor, type BrowserWindow } from 'electron'
import { defaultFocusMinutes, focusMinute, focusTimerChannels, isFocusDuration, type FocusTimerState } from '../../shared/focusTimer'
import { verifySender } from './registerDesktopControls'

function readTimer(path: string): FocusTimerState {
  try {
    const value = JSON.parse(readFileSync(path, 'utf8')) as Partial<FocusTimerState> | null
    if (isFocusDuration(value?.minutes)) {
      const { status, minutes } = value
      if (status === 'ready' || status === 'complete') return { status, minutes }
      if (status === 'running' && typeof value.endsAt === 'number' && Number.isSafeInteger(value.endsAt)
        && value.endsAt > 0) {
        return { status, minutes, endsAt: value.endsAt }
      }
      if (status === 'paused' && typeof value.remainingMs === 'number' && Number.isSafeInteger(value.remainingMs)
        && value.remainingMs > 0 && value.remainingMs <= minutes * focusMinute) {
        return { status, minutes, remainingMs: value.remainingMs }
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error('Could not read the Focus Time timer.', error)
  }
  return { status: 'ready', minutes: defaultFocusMinutes }
}

function writeTimer(path: string, state: FocusTimerState) {
  const temporary = `${path}.${randomUUID()}`
  mkdirSync(dirname(path), { recursive: true })
  try {
    writeFileSync(temporary, JSON.stringify(state), { mode: 0o600 })
    renameSync(temporary, path)
  } finally {
    rmSync(temporary, { force: true })
  }
}

export function registerFocusTimer(getWindow: () => BrowserWindow | null) {
  const path = join(app.getPath('userData'), 'focus-timer.json')
  let state = readTimer(path)
  let timeout: ReturnType<typeof setTimeout> | undefined
  let notification: Notification | undefined

  function publish(next: FocusTimerState) {
    state = next
    const window = getWindow()
    if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
      window.webContents.send(focusTimerChannels.changed, state)
    }
  }

  function finish() {
    const next = { status: 'complete', minutes: state.minutes } as const
    try {
      writeTimer(path, next)
    } catch (error) {
      console.error('Could not save the completed focus timer.', error)
    }
    publish(next)
    if (!Notification.isSupported()) return
    notification = new Notification({ title: 'Focus session complete', body: `Your ${state.minutes}-minute timer has ended.` })
    notification.show()
  }

  function schedule(now = Date.now()) {
    clearTimeout(timeout)
    if (state.status !== 'running') return
    const remaining = state.endsAt - now
    if (remaining <= 0) finish()
    else timeout = setTimeout(schedule, Math.min(remaining, state.minutes * focusMinute))
  }

  function update(next: FocusTimerState) {
    writeTimer(path, next)
    publish(next)
    schedule()
    return state
  }

  function verifyWindow(event: Electron.IpcMainInvokeEvent) {
    if (verifySender(event) !== getWindow()) throw new Error('Focus Time is available in the Command Center.')
  }

  ipcMain.handle(focusTimerChannels.read, (event) => {
    verifyWindow(event)
    schedule()
    return state
  })
  ipcMain.handle(focusTimerChannels.apply, (event, action: unknown) => {
    verifyWindow(event)
    if (typeof action !== 'object' || !action || !('type' in action)) throw new Error('Choose a timer action.')
    const now = Date.now()
    schedule(now)
    if (action.type === 'start' && 'minutes' in action && isFocusDuration(action.minutes)) {
      if (state.status === 'ready' || state.status === 'complete') {
        return update({ status: 'running', minutes: action.minutes, endsAt: now + action.minutes * focusMinute })
      }
    } else if (action.type === 'pause') {
      if (state.status === 'running') {
        const remainingMs = Math.min(state.endsAt - now, state.minutes * focusMinute)
        return update({ status: 'paused', minutes: state.minutes, remainingMs })
      }
    } else if (action.type === 'resume') {
      if (state.status === 'paused') return update({ status: 'running', minutes: state.minutes, endsAt: now + state.remainingMs })
    } else if (action.type === 'reset') {
      if (state.status !== 'ready') return update({ status: 'ready', minutes: state.minutes })
    } else {
      throw new Error('Choose a valid timer action.')
    }
    return state
  })

  powerMonitor.on('resume', () => schedule())
  schedule()
}
