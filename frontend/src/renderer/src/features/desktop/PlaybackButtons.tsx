import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import type { MediaAction, MediaPlayer } from '../../../../shared/desktopControls'

export function PlaybackButtons({ player, disabled, onAction, className }: {
  player: MediaPlayer
  disabled: boolean
  onAction: (action: MediaAction) => Promise<void>
  className: string
}) {
  const playing = player.playback === 'Playing'
  const playLabel = playing ? 'Pause' : 'Play'
  return (
    <div className={className} role="group" aria-label="Playback controls">
      <button type="button" aria-label="Previous track" title="Previous track" disabled={disabled || !player.canPrevious}
        onClick={() => void onAction({ type: 'previous', playerId: player.id })}>
        <SkipBack aria-hidden="true" />
      </button>
      <button type="button" className="jr-media-play" aria-label={playLabel} title={playLabel} disabled={disabled || !player.canPlayPause}
        onClick={() => void onAction({ type: 'play-pause', playerId: player.id })}>
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
      <button type="button" aria-label="Next track" title="Next track" disabled={disabled || !player.canNext}
        onClick={() => void onAction({ type: 'next', playerId: player.id })}>
        <SkipForward aria-hidden="true" />
      </button>
    </div>
  )
}
