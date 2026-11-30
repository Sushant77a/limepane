export type Sport = 'f1' | 'cricket'

export type SportsEvent = {
  title: string
  date: string
  startsAt: number | null
  state: 'upcoming' | 'scheduled-now' | 'in-progress'
  detail?: string
}

export type SportsSnapshot = {
  event: SportsEvent | null
  updatedAt: number
  stale: boolean
}

export type SportsResult =
  | { status: 'ready'; snapshot: SportsSnapshot }
  | { status: 'needs-key' }
  | { status: 'error'; message: string }

export const sportsChannels = { read: 'jarvis:sports-read', saveCricketKey: 'jarvis:sports-save-cricket-key' } as const
export const jolpicaTermsUrl = 'https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md'
export const cricApiTermsUrl = 'https://cricketdata.org/terms-of-use/'
export const cricApiSignupUrl = 'https://cricketdata.org/signup.aspx'

export type SportsApi = {
  read: (sport: Sport) => Promise<SportsResult>
  saveCricketKey: (key: string) => Promise<'saved' | 'session'>
}
