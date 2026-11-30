export const focusTimerChannels = {
  read: 'jarvis:read-focus-timer',
  apply: 'jarvis:apply-focus-timer',
  changed: 'jarvis:focus-timer-changed',
} as const

export const defaultFocusMinutes = 25
export const maxFocusMinutes = 180
export const focusMinute = 60_000

export function isFocusDuration(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= maxFocusMinutes
}

export type FocusTimerState =
  | { status: 'ready' | 'complete'; minutes: number }
  | { status: 'running'; minutes: number; endsAt: number }
  | { status: 'paused'; minutes: number; remainingMs: number }

export type FocusTimerAction = { type: 'start'; minutes: number } | { type: 'pause' | 'resume' | 'reset' }

export type FocusTimerApi = {
  read: () => Promise<FocusTimerState>
  apply: (action: FocusTimerAction) => Promise<FocusTimerState>
  subscribe: (listener: (state: FocusTimerState) => void) => () => void
}
