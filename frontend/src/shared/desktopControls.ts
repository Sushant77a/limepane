export const desktopChannels = {
  pcStatus: 'jarvis:pc-status',
  mediaStatus: 'jarvis:media-status',
  mediaAction: 'jarvis:media-action',
} as const

export type Usage = { used: number; total: number }

export function usagePercent(usage: Usage | null) {
  return usage && usage.total > 0 ? Math.round(usage.used / usage.total * 100) : null
}

export type PcStatus = {
  cpuPercent: number | null
  memory: Usage
  disk: Usage | null
  battery: { percent: number; status: string } | null
}

export type MediaPlayer = {
  id: string
  name: string
  playback: 'Playing' | 'Paused' | 'Stopped'
  title: string | null
  artist: string | null
  canPlayPause: boolean
  canPrevious: boolean
  canNext: boolean
}

export type MediaStatus = {
  audio: { volume: number; muted: boolean } | null
  player: MediaPlayer | null
}

export type MediaAction =
  | { type: 'volume'; value: number }
  | { type: 'mute'; value: boolean }
  | { type: 'previous' | 'play-pause' | 'next'; playerId: string }

export type DesktopControls = {
  pcStatus: () => Promise<PcStatus>
  mediaStatus: () => Promise<MediaStatus>
  mediaAction: (action: MediaAction) => Promise<MediaStatus>
}
