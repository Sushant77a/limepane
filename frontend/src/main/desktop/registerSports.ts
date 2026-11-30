import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { app, ipcMain, safeStorage, type BrowserWindow } from 'electron'
import { sportsChannels, type Sport, type SportsEvent, type SportsResult } from '../../shared/sports'
import { verifySender } from './registerDesktopControls'
import { nextCricketMatch, nextRace, readCricketFeed, readSeason } from './sportsFeeds'

const minute = 60_000
const hour = 60 * minute

function feedCache<T>(ttl: number, load: () => Promise<T>) {
  let saved: { data: T; updatedAt: number } | undefined
  let pending: Promise<{ data: T; updatedAt: number; stale: boolean }> | undefined
  let retryAfter = 0
  let failure: unknown
  return async () => {
    const now = Date.now()
    if (saved && now < saved.updatedAt + ttl) return { ...saved, stale: false }
    if (now < retryAfter) {
      if (saved) return { ...saved, stale: true }
      throw failure
    }
    pending ??= load().then((data) => {
      saved = { data, updatedAt: Date.now() }
      return { ...saved, stale: false }
    }).catch((error: unknown) => {
      failure = error
      retryAfter = Date.now() + 10 * minute
      if (saved) return { ...saved, stale: true }
      throw error
    }).finally(() => { pending = undefined })
    return pending
  }
}

function canStoreKey() {
  return safeStorage.isEncryptionAvailable()
    && (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text')
}

function ready(event: SportsEvent | null, updatedAt: number, stale: boolean): SportsResult {
  return { status: 'ready', snapshot: { event, updatedAt, stale } }
}

export function registerSports(ownsWindow: (window: BrowserWindow) => boolean) {
  const keyPath = join(app.getPath('userData'), 'cricapi-key.enc')
  const f1 = feedCache(6 * hour, async () => {
    const year = new Date().getUTCFullYear()
    const now = Date.now()
    const races = await readSeason(year, app.getVersion())
    if (nextRace(races, now)?.state === 'upcoming') return races
    const nextYear = await readSeason(year + 1, app.getVersion()).catch(() => [])
    return [...races, ...nextYear]
  })
  let key = canStoreKey()
    ? readFile(keyPath).then((encrypted) => safeStorage.decryptString(encrypted)).catch(() => undefined)
    : Promise.resolve(undefined)
  let cricket: ReturnType<typeof cricketFeeds> | undefined
  let pendingSave: Promise<unknown> = Promise.resolve()

  function cricketFeeds(value: string) {
    return {
      key: value,
      current: feedCache(20 * minute, () => readCricketFeed('currentMatches', value)),
      fixtures: feedCache(6 * hour, () => readCricketFeed('matches', value)),
    }
  }

  async function read(sport: Sport): Promise<SportsResult> {
    if (sport === 'f1') {
      const { data, updatedAt, stale } = await f1()
      return ready(nextRace(data, Date.now()), updatedAt, stale)
    }
    const value = await key ?? process.env.JARVIS_CRICAPI_KEY?.trim()
    if (!value) return { status: 'needs-key' }
    if (cricket?.key !== value) cricket = cricketFeeds(value)
    const feeds = cricket
    const current = await feeds.current()
    const event = nextCricketMatch(current.data, Date.now())
    if (event) return ready(event, current.updatedAt, current.stale)
    const fixtures = await feeds.fixtures()
    const next = nextCricketMatch(fixtures.data.filter((item) => item.state === 'upcoming'), Date.now())
    return ready(next, Math.min(current.updatedAt, fixtures.updatedAt), current.stale || fixtures.stale)
  }

  ipcMain.handle(sportsChannels.read, async (event, sport: unknown): Promise<SportsResult> => {
    if (!ownsWindow(verifySender(event))) throw new Error('Sports is available in the Command Center.')
    if (sport !== 'f1' && sport !== 'cricket') throw new Error('Choose Formula 1 or cricket.')
    try {
      return await read(sport)
    } catch (error) {
      const message = error instanceof Error && /^(?:CricAPI|Jolpica|The sports feed|Couldn’t reach the sports feed)/.test(error.message)
        ? error.message : 'Couldn’t update the sports card. Try again later.'
      return { status: 'error', message }
    }
  })

  ipcMain.handle(sportsChannels.saveCricketKey, (event, value: unknown): Promise<'saved' | 'session'> => {
    if (!ownsWindow(verifySender(event))) throw new Error('Sports settings are available in the Command Center.')
    if (typeof value !== 'string' || !/^[a-z\d_-]{8,160}$/i.test(value.trim())) throw new Error('Enter a valid CricAPI key.')
    const next = value.trim()
    const save = pendingSave.then(async () => {
      const persist = canStoreKey()
      if (persist) {
        const temporary = `${keyPath}.${randomUUID()}`
        await mkdir(dirname(keyPath), { recursive: true })
        try {
          await writeFile(temporary, safeStorage.encryptString(next), { mode: 0o600 })
          await rename(temporary, keyPath)
        } finally {
          await rm(temporary, { force: true })
        }
      }
      key = Promise.resolve(next)
      cricket = undefined
      return persist ? 'saved' : 'session'
    })
    pendingSave = save.catch(() => undefined)
    return save
  })
}
