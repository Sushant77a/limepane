import { useRef, useState } from 'react'
import { AppWindow, File, Folder, ListChecks, Pin as PinIcon, Plus, X } from 'lucide-react'
import type { NewPin, Pin, PinnableApp } from '../../../../shared/workspaceTools'
import { AppDialog } from '../../components/AppDialog'

const pinIcons = { app: AppWindow, file: File, folder: Folder, routine: ListChecks }
const visiblePins = 3

type Props = { pins: Pin[]; onChange: (pins: Pin[]) => void; onFocusMode: () => void }

export function PinnedActions({ pins, onChange, onFocusMode }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [apps, setApps] = useState<PinnableApp[] | null>(null)
  const [appId, setAppId] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const workspace = window.jarvisWorkspace

  function showManager() {
    setStatus('')
    dialog.current?.showModal()
    if (!workspace) return
    void workspace.listApps().then(setApps).catch(() => setStatus('Couldn’t load installed apps.'))
  }

  async function update(next: () => Promise<Pin[]>) {
    setStatus('')
    setBusy(true)
    try {
      onChange(await next())
    } catch {
      setStatus('Couldn’t change pinned actions. Remove an old pin or try again.')
    } finally {
      setBusy(false)
    }
  }

  function add(pin: NewPin) {
    if (workspace) void update(() => workspace.addPin(pin))
  }

  async function run(pin: Pin) {
    if (!workspace) return
    setStatus('')
    if (pin.kind === 'routine') {
      dialog.current?.close()
      onFocusMode()
      return
    }
    setBusy(true)
    try {
      await workspace.launchPin(pin.id)
    } catch {
      setStatus(`Couldn’t open ${pin.name}. Check that it’s still available.`)
    } finally {
      setBusy(false)
    }
  }

  function launchButton(pin: Pin) {
    const Icon = pinIcons[pin.kind]
    return (
      <button type="button" title={pin.name} disabled={busy} onClick={() => void run(pin)}>
        <Icon aria-hidden="true" /><span>{pin.name}</span>
      </button>
    )
  }

  return (
    <section className="jr-pins" aria-label="Pinned actions">
      <div className="jr-pins-heading">
        <h2><PinIcon aria-hidden="true" /> Pinned actions</h2>
        <button type="button" className="jr-workspace-icon" aria-label="Manage pinned actions" title="Manage pinned actions" aria-haspopup="dialog" onClick={showManager}>
          <Plus aria-hidden="true" />
        </button>
      </div>
      {pins.length > 0 && <ul className="jr-pins-shortcuts">
        {pins.slice(0, visiblePins).map((pin) => <li key={pin.id}>{launchButton(pin)}</li>)}
      </ul>}
      {pins.length > visiblePins && <button type="button" className="jr-all-pins" onClick={showManager}>View all {pins.length} pins</button>}
      {status && !dialog.current?.open && <p className="jr-workspace-note" role="status">{status}</p>}
      <AppDialog dialog={dialog} title="Pinned actions" tone="copper" onClose={() => setStatus('')}>
        <div className="jr-workspace-content">
          {workspace ? (
            <>
              <div className="jr-pin-types">
                <button type="button" disabled={busy} onClick={() => add({ kind: 'folder' })}><Folder aria-hidden="true" /> Pin folder</button>
                <button type="button" disabled={busy} onClick={() => add({ kind: 'file' })}><File aria-hidden="true" /> Pin file</button>
                <button type="button" disabled={busy} onClick={() => add({ kind: 'routine' })}><ListChecks aria-hidden="true" /> Pin focus preview</button>
              </div>
              <form className="jr-app-picker" onSubmit={(event) => {
                event.preventDefault()
                if (appId) add({ kind: 'app', appId })
              }}>
                <select aria-label="Installed app" value={appId} onChange={(event) => setAppId(event.target.value)} disabled={busy || !apps?.length}>
                  <option value="">{apps === null ? 'Loading installed apps…' : apps.length ? 'Choose an installed app' : 'No installed apps found'}</option>
                  {apps?.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}
                </select>
                <button type="submit" disabled={busy || !appId}>Pin app</button>
              </form>
              {status && <p className="jr-workspace-note" role="status">{status}</p>}
              {pins.length > 0 && <ul className="jr-workspace-list jr-managed-pins" aria-label="Saved pins">
                {pins.map((pin) => (
                  <li key={pin.id}>
                    {launchButton(pin)}
                    <button type="button" className="jr-workspace-icon" aria-label={`Remove ${pin.name}`} title="Remove pin" disabled={busy} onClick={() => void update(() => workspace.removePin(pin.id))}>
                      <X aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>}
            </>
          ) : <p className="jr-workspace-note">Open the Jarvis desktop app to manage pins.</p>}
        </div>
      </AppDialog>
    </section>
  )
}
