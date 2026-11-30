import { useRef } from 'react'
import { Music, Music2, Volume2, VolumeX } from 'lucide-react'
import { AppDialog } from '../../components/AppDialog'
import { PlaybackButtons } from './PlaybackButtons'
import type { useMediaControls } from './useMediaControls'
import './media-controls.css'

export function MediaControlsPanel({ status, error, busy, controlsDisabled, volume, apply, changeVolume, clearActionError }:
  ReturnType<typeof useMediaControls>) {
  const dialog = useRef<HTMLDialogElement>(null)
  const player = status?.player
  const audio = status?.audio
  const trackDetail = player
    ? [player.artist, player.title ? player.name : null].filter(Boolean).join(' · ')
    : 'Start playback in a supported media app.'

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          clearActionError()
          dialog.current?.showModal()
        }}
      >
        <Music aria-hidden="true" /> Media controls
      </button>
      <AppDialog dialog={dialog} title="Media controls" className="jr-media-dialog" tone="rose">
        <div className="jr-media-content">
          {error && <p role="status">{error}</p>}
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
                {player && <PlaybackButtons className="jr-media-buttons" player={player} disabled={controlsDisabled} onAction={apply} />}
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
