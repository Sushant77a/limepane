import { useEffect, useRef, useState } from 'react'
import { Music, Music2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import type { MediaAction } from '../../../../shared/desktopControls'
import { AppDialog } from '../../components/AppDialog'
import { useDesktopStatus } from './useDesktopStatus'
import './media-controls.css'

export function MediaControlsPanel() {
  const dialog = useRef<HTMLDialogElement>(null)
  const volumeTimer = useRef<number | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [volumeDraft, setVolumeDraft] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const desktop = window.jarvisDesktop
  const { status, setStatus, error } = useDesktopStatus(open && !busy, desktop?.mediaStatus)
  const player = status?.player
  const audio = status?.audio
  const volume = volumeDraft ?? audio?.volume ?? 0
  const controlsDisabled = busy || volumeDraft !== null
  const playing = player?.playback === 'Playing'
  const trackDetail = player
    ? [player.artist, player.title ? player.name : null].filter(Boolean).join(' · ')
    : 'Start playback in a supported media app.'

  useEffect(() => () => window.clearTimeout(volumeTimer.current), [])

  async function apply(action: MediaAction) {
    if (!desktop) return
    setBusy(true)
    setActionError('')
    try {
      setStatus(await desktop.mediaAction(action))
    } catch {
      setActionError('Couldn’t apply the media control. Try again.')
    } finally {
      setBusy(false)
      if (action.type === 'volume') setVolumeDraft(null)
    }
  }

  function changeVolume(value: number) {
    setVolumeDraft(value)
    window.clearTimeout(volumeTimer.current)
    volumeTimer.current = window.setTimeout(() => void apply({ type: 'volume', value }), 150)
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal()
          setActionError('')
          setOpen(true)
        }}
      >
        <Music aria-hidden="true" /> Media controls
      </button>
      <AppDialog dialog={dialog} title="Media controls" className="jr-media-dialog" tone="rose" onClose={() => setOpen(false)}>
        <div className="jr-media-content">
          {(actionError || error) && <p role="status">{actionError || error}</p>}
          {!status && !error && <p role="status">Reading desktop media…</p>}
          {status && (
            <>
              <section className="jr-media-player" aria-label="Playback" data-playback={player?.playback}>
                <div className="jr-media-hero">
                  <div className="jr-media-art" aria-hidden="true">
                    <div className="jr-media-record" />
                    <Music2 />
                  </div>
                  <div className="jr-media-track" aria-live="polite">
                    {player && <div className="jr-media-state"><span />{player.playback}</div>}
                    <h3>{player ? player.title || player.name : 'Nothing playing'}</h3>
                    {trackDetail && <p>{trackDetail}</p>}
                  </div>
                </div>
                {player && (
                  <div className="jr-media-buttons" role="group" aria-label="Playback controls">
                    <button type="button" aria-label="Previous track" title="Previous track" disabled={controlsDisabled || !player.canPrevious} onClick={() => void apply({ type: 'previous', playerId: player.id })}>
                      <SkipBack aria-hidden="true" />
                    </button>
                    <button type="button" className="jr-media-play" aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'} disabled={controlsDisabled || !player.canPlayPause} onClick={() => void apply({ type: 'play-pause', playerId: player.id })}>
                      {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                    </button>
                    <button type="button" aria-label="Next track" title="Next track" disabled={controlsDisabled || !player.canNext} onClick={() => void apply({ type: 'next', playerId: player.id })}>
                      <SkipForward aria-hidden="true" />
                    </button>
                  </div>
                )}
              </section>
              <section className="jr-media-output" aria-label="System audio">
                {audio ? (
                  <div className="jr-media-volume">
                    <label>
                      <span>Output volume <strong>{volume}%</strong></span>
                      <input type="range" min={0} max={100} value={Math.min(volume, 100)} aria-label="Output volume" disabled={busy} onChange={(event) => changeVolume(Number(event.target.value))} />
                    </label>
                    <button type="button" aria-label={audio.muted ? 'Unmute audio' : 'Mute audio'} title={audio.muted ? 'Unmute audio' : 'Mute audio'} aria-pressed={audio.muted} disabled={controlsDisabled} onClick={() => void apply({ type: 'mute', value: !audio.muted })}>
                      {audio.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                    </button>
                  </div>
                ) : <p>System audio is unavailable.</p>}
              </section>
            </>
          )}
        </div>
      </AppDialog>
    </>
  )
}
