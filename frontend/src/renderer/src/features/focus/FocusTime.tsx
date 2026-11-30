import { useEffect, useState, type FormEvent, type RefObject } from 'react'
import { Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { defaultFocusMinutes, focusMinute, isFocusDuration, maxFocusMinutes, type FocusTimerState } from '../../../../shared/focusTimer'
import { AppDialog } from '../../components/AppDialog'
import type { useFocusTimer } from './useFocusTimer'
import './focus-time.css'

const presets = [25, 50, 90]
const statusText = { ready: 'Ready', running: 'Focusing', paused: 'Paused', complete: 'Complete' }

function useRemainingTime(state: FocusTimerState | null, duration: number) {
  const [now, setNow] = useState(Date.now)
  const endsAt = state?.status === 'running' ? state.endsAt : null

  useEffect(() => {
    if (endsAt === null) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [endsAt])

  if (endsAt !== null) return Math.max(0, Math.min(duration, endsAt - now))
  if (state?.status === 'paused') return state.remainingMs
  return state?.status === 'complete' ? 0 : duration
}

function formatTime(remaining: number) {
  const seconds = Math.ceil(remaining / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function FocusTime({ timer, dialog }: {
  timer: ReturnType<typeof useFocusTimer>
  dialog: RefObject<HTMLDialogElement | null>
}) {
  const { state, busy, error, apply } = timer
  const [draft, setDraft] = useState<string | null>(null)
  const minutes = state?.minutes ?? defaultFocusMinutes
  const duration = minutes * focusMinute
  const remaining = useRemainingTime(state, duration)
  const running = state?.status === 'running'
  const paused = state?.status === 'paused'
  const editing = !!state && !running && !paused
  const requestedMinutes = draft ?? String(minutes)
  const configuring = editing && (state.status === 'ready' || draft !== null) && isFocusDuration(Number(requestedMinutes))
  const dialogDuration = configuring ? Number(requestedMinutes) * focusMinute : duration
  const actionLabel = running ? 'Pause' : paused ? 'Resume' : 'Start'
  const ActionIcon = running ? Pause : Play
  const clock = state ? formatTime(remaining) : '–:––'
  const dialogClock = configuring ? formatTime(dialogDuration) : clock
  const status = state ? statusText[state.status] : 'Loading…'

  function open() {
    dialog.current?.showModal()
  }

  async function toggle(nextMinutes = minutes) {
    const next = await apply(running ? { type: 'pause' } : paused ? { type: 'resume' } : { type: 'start', minutes: nextMinutes })
    if (next?.status === 'running') setDraft(null)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void toggle(Number(requestedMinutes))
  }

  return (
    <>
      <section className="jr-card jr-focus-card" data-status={state?.status} aria-labelledby="jr-focus-card-title">
        <h2 id="jr-focus-card-title">Focus Time</h2>
        <div className="jr-focus-card-controls">
          <button type="button" className="jr-focus-card-clock" aria-label="Open Focus Time" aria-haspopup="dialog" aria-describedby="jr-focus-card-time" title="Open Focus Time" onClick={open}>
            <span id="jr-focus-card-time">{clock}</span>
          </button>
          <button type="button" className="jr-focus-card-action" title={`${actionLabel} focus timer`} aria-label={`${actionLabel} focus timer`} disabled={!state || busy} onClick={() => void toggle()}>
            <ActionIcon aria-hidden="true" />
          </button>
        </div>
        <progress className="jr-focus-card-progress" aria-hidden="true" max={duration} value={duration - remaining} />
        <p className="jr-focus-card-status" role="status" title={error || undefined}>{error ? 'Timer error' : status}</p>
      </section>
      <AppDialog dialog={dialog} title="Focus Time" tone="mint" className="jr-focus-dialog" onClose={() => setDraft(null)}>
        <div className="jr-focus-display">
          <p className="jr-focus-state" role="status"><Timer aria-hidden="true" />{status}</p>
          <p className="jr-focus-clock" role="timer" aria-label="Time remaining">{dialogClock}</p>
          <progress aria-label="Focus session progress" max={dialogDuration} value={configuring ? 0 : duration - remaining} />
        </div>
        <form className="jr-focus-form" onSubmit={submit}>
          {editing && (
            <div className="jr-focus-duration">
              <label htmlFor="jr-focus-minutes">Duration (minutes)</label>
              <div className="jr-focus-duration-controls">
                <input id="jr-focus-minutes" type="number" min={1} max={maxFocusMinutes} step={1} required value={requestedMinutes} onChange={(event) => setDraft(event.target.value)} />
                <div className="jr-focus-presets" role="group" aria-label="Duration presets">
                  {presets.map((preset) => (
                    <button key={preset} type="button" aria-pressed={Number(requestedMinutes) === preset} onClick={() => setDraft(String(preset))}>{preset} min</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="jr-focus-actions">
            <button type="submit" className="jr-focus-primary" disabled={!state || busy || (editing && !isFocusDuration(Number(requestedMinutes)))}>
              <ActionIcon aria-hidden="true" />{actionLabel}
            </button>
            <button type="button" disabled={!state || busy || state.status === 'ready'} onClick={() => void apply({ type: 'reset' })}>
              <RotateCcw aria-hidden="true" />Reset
            </button>
          </div>
          {error && <p className="jr-dialog-note" role="alert">{error}</p>}
        </form>
      </AppDialog>
    </>
  )
}
