import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Flag, KeyRound } from 'lucide-react'
import { cricApiSignupUrl, cricApiTermsUrl, jolpicaTermsUrl, type Sport, type SportsResult } from '../../../../shared/sports'
import { AppDialog } from '../../components/AppDialog'
import './sports-card.css'

const sportKey = 'jarvis.sports-tab'
const dateTime = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const dateOnly = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

function savedSport(): Sport {
  try {
    return localStorage.getItem(sportKey) === 'cricket' ? 'cricket' : 'f1'
  } catch {
    return 'f1'
  }
}

export function SportsCard({ active }: { active: boolean }) {
  const [sport, setSport] = useState(savedSport)
  const [result, setResult] = useState<SportsResult | null>(null)
  const [revision, setRevision] = useState(0)
  const [key, setKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const api = window.jarvisSports

  useEffect(() => {
    if (!active || !api) return
    let closed = false
    let timer: number | undefined
    const refresh = async () => {
      const next = await api.read(sport).catch((): SportsResult => ({ status: 'error', message: 'Couldn’t update the sports card.' }))
      if (closed) return
      setResult(next)
      if (next.status !== 'needs-key') timer = window.setTimeout(refresh, 60_000)
    }
    void refresh()
    return () => {
      closed = true
      window.clearTimeout(timer)
    }
  }, [active, api, revision, sport])

  function selectSport(next: Sport) {
    if (next === sport) return
    setSport(next)
    setResult(null)
    try {
      localStorage.setItem(sportKey, next)
    } catch {
      // The last selection stays available during this session.
    }
  }

  async function saveKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!api || saving) return
    setSaving(true)
    setNotice('')
    try {
      const storage = await api.saveCricketKey(key)
      selectSport('cricket')
      setKey('')
      setResult(null)
      setRevision((current) => current + 1)
      if (storage === 'saved') dialog.current?.close()
      else setNotice('Key saved for this session. Set JARVIS_CRICAPI_KEY in the desktop environment to keep it across restarts.')
    } catch {
      setNotice('Couldn’t save the key. Check the value and try again.')
    } finally {
      setSaving(false)
    }
  }

  const snapshot = result?.status === 'ready' ? result.snapshot : undefined
  const event = snapshot?.event
  const live = event?.state === 'in-progress' && !snapshot?.stale
  const scheduledNow = event?.state === 'scheduled-now' && !snapshot?.stale
  const source = sport === 'f1' ? { name: 'Jolpica', url: jolpicaTermsUrl } : { name: 'CricAPI', url: cricApiTermsUrl }
  const eventTime = !event ? null : event.startsAt === null
    ? dateOnly.format(new Date(`${event.date}T12:00:00`))
    : dateTime.format(event.startsAt)

  return (
    <section className="jr-card jr-sports-card" aria-labelledby="jr-sports-title" data-sport={sport}>
      <header className="jr-sports-header">
        <h2 id="jr-sports-title"><Flag aria-hidden="true" /> Sports</h2>
        <div className="jr-sports-switch" role="group" aria-label="Sport">
          <button type="button" aria-pressed={sport === 'f1'} onClick={() => selectSport('f1')}>F1</button>
          <button type="button" aria-pressed={sport === 'cricket'} onClick={() => selectSport('cricket')}>Cricket</button>
        </div>
      </header>
      <div className="jr-sports-event" aria-live="polite">
        {event ? (
          <>
            <p className="jr-sports-name" title={event.title}>{event.title}</p>
            <p className="jr-sports-detail" title={event.detail ?? eventTime ?? undefined}>
              {snapshot?.stale ? 'Last update unavailable' : live ? <><b>In progress</b>{event.detail && ` · ${event.detail}`}</>
                : scheduledNow ? 'Scheduled now' : eventTime}
            </p>
          </>
        ) : (
          <p className="jr-sports-detail">
            {!api ? 'Open Limepane desktop to load sports' : result?.status === 'needs-key' ? 'Add your CricAPI key'
              : result?.status === 'error' ? result.message : snapshot ? 'No upcoming events in the feed' : 'Loading schedule…'}
          </p>
        )}
      </div>
      <footer className="jr-sports-footer">
        <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
        {live && snapshot && <span title="CricAPI can be a few minutes behind">Checked {clock.format(snapshot.updatedAt)}</span>}
        {sport === 'cricket' && api && (
          <button type="button" aria-label="CricAPI settings" title="CricAPI settings" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
            <KeyRound aria-hidden="true" /> {result?.status === 'needs-key' ? 'Add key' : 'Key'}
          </button>
        )}
      </footer>
      <AppDialog dialog={dialog} title="Sports settings" tone="mint" onClose={() => { setKey(''); setNotice('') }}>
        <form className="jr-preview-form" onSubmit={(event) => void saveKey(event)}>
          <label className="jr-preview-field">
            CricAPI key
            <input type="password" value={key} onChange={(event) => setKey(event.target.value)}
              autoComplete="off" spellCheck={false} maxLength={160} required />
          </label>
          <p className="jr-dialog-note">Get a <a href={cricApiSignupUrl} target="_blank" rel="noreferrer">free CricAPI key</a> for personal use.</p>
          {notice && <p className="jr-dialog-note" role="status">{notice}</p>}
          <button type="submit" className="jr-preview-submit" disabled={saving || !key.trim()}>{saving ? 'Saving…' : 'Save key'}</button>
        </form>
      </AppDialog>
    </section>
  )
}
