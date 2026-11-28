import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { MediaAction, MediaPlayer, MediaStatus } from '../../shared/desktopControls'

const execute = promisify(execFile)
const audioSink = '@DEFAULT_AUDIO_SINK@'
const playerName = /^org\.mpris\.MediaPlayer2\.[\w.-]+$/
const playerPath = '/org/mpris/MediaPlayer2'
const playerInterface = 'org.mpris.MediaPlayer2.Player'

type Property = { data?: unknown }
type Properties = Record<string, Property>

async function run(command: 'wpctl' | 'busctl', args: string[]): Promise<string> {
  const { stdout } = await execute(command, args, {
    timeout: 1800,
    maxBuffer: 256 * 1024,
    env: { ...process.env, LC_ALL: 'C' },
  })
  return stdout
}

async function readAudio(): Promise<MediaStatus['audio']> {
  try {
    const output = await run('wpctl', ['get-volume', audioSink])
    const match = /^Volume:\s+(\d+(?:\.\d+)?)/.exec(output)
    if (!match) return null
    return { volume: Math.round(Number(match[1]) * 100), muted: output.includes('[MUTED]') }
  } catch {
    return null
  }
}

function asProperties(data: unknown): Properties {
  const value = Array.isArray(data) ? data[0] : data
  return value && typeof value === 'object' ? value as Properties : {}
}

async function readPlayer(id: string): Promise<MediaPlayer | null> {
  try {
    const output = await run('busctl', [
      '--user', '--json=short', 'call', id, playerPath,
      'org.freedesktop.DBus.Properties', 'GetAll', 's', playerInterface,
    ])
    const properties = asProperties((JSON.parse(output) as Property).data)
    const playback = properties.PlaybackStatus?.data
    if (playback !== 'Playing' && playback !== 'Paused' && playback !== 'Stopped') return null

    const metadata = asProperties(properties.Metadata?.data)
    const title = metadata['xesam:title']?.data
    const artists = metadata['xesam:artist']?.data
    const canControl = properties.CanControl?.data === true
    const identity = await run('busctl', [
      '--user', '--json=short', 'get-property', id, playerPath, 'org.mpris.MediaPlayer2', 'Identity',
    ]).then((value) => (JSON.parse(value) as Property).data).catch(() => null)

    return {
      id,
      name: typeof identity === 'string' && identity ? identity : id.split('.')[3],
      playback,
      title: typeof title === 'string' ? title : null,
      artist: Array.isArray(artists) ? artists.filter((artist) => typeof artist === 'string').join(', ') : null,
      canPlayPause: canControl && properties[playback === 'Playing' ? 'CanPause' : 'CanPlay']?.data === true,
      canPrevious: canControl && properties.CanGoPrevious?.data === true,
      canNext: canControl && properties.CanGoNext?.data === true,
    }
  } catch {
    return null
  }
}

async function findPlayer(): Promise<MediaPlayer | null> {
  const output = await run('busctl', ['--user', '--no-legend', 'list']).catch(() => '')
  const ids = output.split('\n').map((line) => line.trim().split(/\s+/, 1)[0]).filter((name) => playerName.test(name))
  const players = (await Promise.all(ids.map(readPlayer))).filter((player) => player !== null)
  return players.find((player) => player.playback === 'Playing')
    ?? players.find((player) => player.playback === 'Paused')
    ?? players[0]
    ?? null
}

export async function readMediaStatus(): Promise<MediaStatus> {
  const [audio, player] = await Promise.all([readAudio(), findPlayer()])
  return { audio, player }
}

function isMediaAction(value: unknown): value is MediaAction {
  if (!value || typeof value !== 'object' || !('type' in value)) return false

  switch (value.type) {
    case 'volume':
      return 'value' in value && typeof value.value === 'number' && Number.isInteger(value.value)
        && value.value >= 0 && value.value <= 100
    case 'mute':
      return 'value' in value && typeof value.value === 'boolean'
    case 'previous':
    case 'play-pause':
    case 'next':
      return 'playerId' in value && typeof value.playerId === 'string' && playerName.test(value.playerId)
    default:
      return false
  }
}

export async function runMediaAction(action: unknown): Promise<MediaStatus> {
  if (!isMediaAction(action)) throw new Error('Invalid media control.')
  if (action.type === 'volume') {
    await run('wpctl', ['set-volume', audioSink, `${action.value}%`])
  } else if (action.type === 'mute') {
    await run('wpctl', ['set-mute', audioSink, action.value ? '1' : '0'])
  } else {
    const methods = { previous: 'Previous', 'play-pause': 'PlayPause', next: 'Next' } as const
    await run('busctl', ['--user', 'call', action.playerId, playerPath, playerInterface, methods[action.type]])
  }
  return readMediaStatus()
}
