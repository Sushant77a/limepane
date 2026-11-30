import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CodeXml, Cpu, MemoryStick, Music2, NotebookPen, SquareTerminal } from 'lucide-react'
import { usagePercent, type PcStatus } from '../../../../shared/desktopControls'
import { PlaybackButtons } from '../desktop/PlaybackButtons'
import type { useMediaControls } from '../desktop/useMediaControls'
import { localDateKey } from '../workspace/localDate'
import type { useTodoTasks } from '../workspace/useTodoTasks'
import { SportsCard } from './SportsCard'
import './command-cards.css'

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

function NextUpCard({ tasks, setDone, saveError }: ReturnType<typeof useTodoTasks>) {
  const [now, setNow] = useState(() => new Date())
  const heading = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const nextDay = new Date(now)
  nextDay.setHours(24, 0, 0, 0)
  const midnight = nextDay.getTime()
  const today = localDateKey(now)
  const tomorrow = localDateKey(nextDay)
  const nextTasks = tasks.filter((task) => !task.done)
    .sort((left, right) => (left.dueDate || 'undated').localeCompare(right.dueDate || 'undated'))
    .slice(0, 2)

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(new Date()), Math.max(0, midnight - Date.now()))
    return () => window.clearTimeout(timer)
  }, [midnight])

  function complete(id: string, index: number) {
    if (!setDone(id, true)) return
    const other = list.current?.querySelectorAll('input')[index === 0 ? 1 : 0]
    const nextFocus = other ?? heading.current
    nextFocus?.focus()
  }

  return (
    <section className="jr-card" aria-labelledby="jr-next-up-title">
      <h2 id="jr-next-up-title" ref={heading} tabIndex={-1}>Next up</h2>
      {nextTasks.length > 0 ? (
        <ul ref={list} className="jr-card-tasks">
          {nextTasks.map(({ id, title, dueDate }, index) => {
            const date = !dueDate ? 'No date' : dueDate === today ? 'Today' : dueDate === tomorrow ? 'Tomorrow'
              : dueDate < today ? 'Overdue' : shortDate.format(new Date(`${dueDate}T12:00:00`))
            return (
              <li key={id}>
                <label title={title}>
                  <input type="checkbox" checked={false} onChange={() => complete(id, index)} />
                  <span>{title}</span>
                  <small data-overdue={date === 'Overdue'}>{date}</small>
                </label>
              </li>
            )
          })}
        </ul>
      ) : <p className="jr-card-message">No open tasks</p>}
      {saveError && <p className="jr-card-message" role="alert">Couldn’t save tasks.</p>}
    </section>
  )
}

function NowPlayingCard({ status, error, apply, controlsDisabled }: ReturnType<typeof useMediaControls>) {
  const player = status?.player
  const title = player?.title || player?.name

  return (
    <section className="jr-card" aria-labelledby="jr-now-playing-title">
      <h2 id="jr-now-playing-title">Now playing</h2>
      <div className="jr-card-media">
        <span className="jr-card-art" data-playing={player?.playback === 'Playing'} aria-hidden="true"><Music2 /></span>
        <div className="jr-card-track">
          <p title={title}>{title ?? (error ? 'Playback unavailable' : 'Nothing playing')}</p>
          {player && <PlaybackButtons className="jr-card-playback" player={player} disabled={controlsDisabled} onAction={apply} />}
        </div>
      </div>
      {error && player && <p className="jr-card-message" role="status">Couldn’t update playback.</p>}
    </section>
  )
}

function PcStatusCard({ status, error }: { status: PcStatus | null; error: string }) {
  const memory = status ? usagePercent(status.memory) : null
  const cpu = status?.cpuPercent
  return (
    <section className="jr-card" aria-labelledby="jr-pc-card-title">
      <h2 id="jr-pc-card-title">PC status</h2>
      {status && !error ? (
        <dl className="jr-card-metrics">
          <div><dt><Cpu aria-hidden="true" />CPU</dt><dd>{cpu == null ? '—' : `${cpu}%`}</dd></div>
          <div><dt><MemoryStick aria-hidden="true" />RAM</dt><dd>{memory === null ? '—' : `${memory}%`}</dd></div>
        </dl>
      ) : <p className="jr-card-message">{error ? 'Status unavailable' : 'Reading system status…'}</p>}
    </section>
  )
}

export function CommandCards({ todo, media, pc, onOpenTerminal, onOpenDsa, onOpenNotes, focusTime, active }: {
  todo: ReturnType<typeof useTodoTasks>
  media: ReturnType<typeof useMediaControls>
  pc: { status: PcStatus | null; error: string }
  onOpenTerminal: () => void
  onOpenDsa: (launcher: HTMLButtonElement) => void
  onOpenNotes: () => void
  focusTime: ReactNode
  active: boolean
}) {
  return (
    <section className="jr-card-shelf" aria-label="Quick access">
      <div className="jr-card-row">
        <NextUpCard {...todo} />
        <NowPlayingCard {...media} />
        <section className="jr-card" aria-labelledby="jr-pinned-tools-title">
          <h2 id="jr-pinned-tools-title">Pinned tools</h2>
          <div className="jr-card-tools">
            <button type="button" title="Terminal workspace" aria-label="Open Terminal workspace" onClick={onOpenTerminal}>
              <SquareTerminal aria-hidden="true" />
            </button>
            <button type="button" title="DSA Understander" aria-label="Open DSA Understander" onClick={(event) => onOpenDsa(event.currentTarget)}>
              <CodeXml aria-hidden="true" />
            </button>
            <button type="button" title="Quick Notes" aria-label="Open Quick Notes" aria-haspopup="dialog" onClick={onOpenNotes}>
              <NotebookPen aria-hidden="true" />
            </button>
          </div>
        </section>
        <PcStatusCard {...pc} />
        <SportsCard active={active} />
        {focusTime}
      </div>
    </section>
  )
}
