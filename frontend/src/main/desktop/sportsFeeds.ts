import type { SportsEvent } from '../../shared/sports'

const hour = 60 * 60_000
type Data = Record<string, unknown>
type CricketMatch = SportsEvent & { startsAt: number }

function object(value: unknown): Data {
  return value && typeof value === 'object' ? value as Data : {}
}

async function json(url: string | URL, headers?: Record<string, string>) {
  const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(10_000) })
  if (response.status === 429) throw new Error('The sports feed has reached its request limit. Try again later.')
  if (!response.ok) throw new Error('Couldn’t reach the sports feed. Try again later.')
  return object(await response.json())
}

export async function readSeason(year: number, version: string) {
  const data = await json(`https://api.jolpi.ca/ergast/f1/${year}/races/?limit=100`, {
    'User-Agent': `Limepane/${version}`,
  })
  const races = object(object(data.MRData).RaceTable).Races
  if (!Array.isArray(races)) throw new Error('Jolpica returned an unreadable schedule.')
  return races.flatMap((value): SportsEvent[] => {
    const { raceName, date, time } = object(value)
    if (typeof raceName !== 'string' || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) return []
    const start = typeof time === 'string' ? Date.parse(`${date}T${time}`) : NaN
    return [{ title: raceName, date, startsAt: Number.isFinite(start) ? start : null, state: 'upcoming' }]
  })
}

export function nextRace(events: SportsEvent[], now: number) {
  const today = new Date(now).toISOString().slice(0, 10)
  for (const event of events) {
    if (event.startsAt === null) {
      if (event.date >= today) return event
    } else if (event.startsAt > now) {
      return event
    } else if (event.startsAt + 4 * hour > now) {
      return { ...event, state: 'scheduled-now' } as const
    }
  }
  return null
}

function scoreLine(value: unknown) {
  if (!Array.isArray(value)) return undefined
  const { inning, r, w, o } = object(value.at(-1))
  if (typeof inning !== 'string' || typeof r !== 'number' || typeof w !== 'number' || typeof o !== 'number') return undefined
  return `${inning.replace(/\s+Innings?\s*\d*$/i, '')} ${r}/${w} · ${o} ov`
}

export async function readCricketFeed(path: 'currentMatches' | 'matches', key: string): Promise<CricketMatch[]> {
  const url = new URL(`https://api.cricapi.com/v1/${path}`)
  url.searchParams.set('apikey', key)
  url.searchParams.set('offset', '0')
  const data = await json(url)
  if (data.status !== 'success' || !Array.isArray(data.data)) {
    const reason = String(data.reason ?? data.status ?? '')
    if (/limit|quota|hits/i.test(reason)) throw new Error('CricAPI’s request limit was reached. Try again later.')
    if (/key|auth|invalid/i.test(reason)) throw new Error('CricAPI rejected the key. Check it in Sports settings.')
    throw new Error('CricAPI couldn’t load matches. Try again later.')
  }
  return data.data.flatMap((value): CricketMatch[] => {
    const match = object(value)
    const { name, dateTimeGMT, matchStarted, matchEnded, status } = match
    if (typeof name !== 'string' || typeof dateTimeGMT !== 'string' || matchEnded === true) return []
    const startsAt = Date.parse(/(?:z|[+-]\d{2}:?\d{2})$/i.test(dateTimeGMT) ? dateTimeGMT : `${dateTimeGMT}Z`)
    if (!Number.isFinite(startsAt)) return []
    const state = matchStarted === true && matchEnded === false ? 'in-progress' : 'upcoming'
    return [{
      title: name, date: dateTimeGMT.slice(0, 10), startsAt, state,
      detail: state === 'in-progress' ? scoreLine(match.score) ?? (typeof status === 'string' ? status : undefined) : undefined,
    }]
  })
}

export function nextCricketMatch(events: CricketMatch[], now: number) {
  const active = events.filter((event) => event.state === 'in-progress')
    .sort((left, right) => right.startsAt - left.startsAt)
  const upcoming = events.filter((event) => event.state === 'upcoming' && event.startsAt > now)
    .sort((left, right) => left.startsAt - right.startsAt)
  return active[0] ?? upcoming[0] ?? null
}
