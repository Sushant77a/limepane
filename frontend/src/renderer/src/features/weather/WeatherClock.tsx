import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  Clock, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, X,
} from 'lucide-react'
import { weatherAttributionUrl } from '../../../../shared/weather'
import { findWeatherPlaces, isWeatherPlace, readWeather, type CurrentWeather, type WeatherPlace } from './weatherApi'
import './weather-clock.css'

const locationKey = 'jarvis.weather-place'
const weatherRefreshInterval = 15 * 60_000
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

function LocalClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer: number
    const tick = () => {
      const current = new Date()
      setNow(current)
      timer = window.setTimeout(tick, 60_000 - (current.getTime() % 60_000))
    }

    tick()
    return () => window.clearTimeout(timer)
  }, [])

  const time = timeFormat.format(now)
  return (
    <time className="jr-local-time" dateTime={now.toISOString()} aria-label={`Local time ${time}`}>
      <Clock aria-hidden="true" />
      {time}
    </time>
  )
}

function loadPlace(): WeatherPlace | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(locationKey) ?? 'null')
    return isWeatherPlace(saved) ? saved : null
  } catch {
    return null
  }
}

function describeWeather(reading: CurrentWeather | null) {
  if (!reading) return { Icon: CloudSun, label: '' }
  const { code, isDay } = reading
  if (code >= 95) return { Icon: CloudLightning, label: 'Thunderstorms' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { Icon: CloudSnow, label: 'Snow' }
  if (code >= 51) return { Icon: CloudRain, label: 'Rain' }
  if (code >= 45) return { Icon: CloudFog, label: 'Fog' }
  if (code === 0) return { Icon: isDay ? Sun : Moon, label: 'Clear' }
  if (code <= 2) return { Icon: CloudSun, label: 'Partly cloudy' }
  return { Icon: Cloud, label: 'Overcast' }
}

export function WeatherClock() {
  const dialog = useRef<HTMLDialogElement>(null)
  const searchRequest = useRef<AbortController | null>(null)
  const titleId = useId()
  const [place, setPlace] = useState(loadPlace)
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [weatherError, setWeatherError] = useState('')
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<WeatherPlace[]>([])
  const [searchMessage, setSearchMessage] = useState('')

  useEffect(() => {
    if (!place) return
    const request = new AbortController()

    const refresh = async () => {
      try {
        const next = await readWeather(place, request.signal)
        if (request.signal.aborted) return
        setWeather(next)
        setWeatherError('')
      } catch {
        if (request.signal.aborted) return
        setWeather(null)
        setWeatherError('Weather is currently unavailable.')
      }
    }

    void refresh()
    const timer = window.setInterval(() => void refresh(), weatherRefreshInterval)
    return () => {
      request.abort()
      window.clearInterval(timer)
    }
  }, [place])

  useEffect(() => () => searchRequest.current?.abort(), [])

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = query.trim()
    if (text.length < 2) return

    searchRequest.current?.abort()
    const request = new AbortController()
    searchRequest.current = request
    setMatches([])
    setSearchMessage('Searching…')
    try {
      const results = await findWeatherPlaces(text, request.signal)
      if (request.signal.aborted) return
      setMatches(results)
      setSearchMessage(results.length ? '' : 'No matching cities. Try a different name.')
    } catch {
      if (!request.signal.aborted) setSearchMessage('Couldn’t search for cities. Try again.')
    }
  }

  function selectPlace(next: WeatherPlace) {
    setWeather(null)
    setWeatherError('')
    setPlace(next)
    setQuery('')
    setMatches([])
    try {
      localStorage.setItem(locationKey, JSON.stringify(next))
    } catch {
      // The selected city remains available for this session.
    }
    dialog.current?.close()
  }

  const { Icon, label } = describeWeather(weather)
  const temperature = weather ? `${weather.temperature}°C` : ''
  const weatherSummary = weather ? [place?.name, temperature, label].join(' · ') : weatherError

  return (
    <div className="jr-weather-clock">
      <LocalClock />
      <button
        type="button"
        className="jr-weather-trigger"
        aria-haspopup="dialog"
        aria-label={place ? `Weather for ${place.name}` : 'Choose a weather city'}
        title={weatherSummary || 'Choose a weather city'}
        onClick={() => dialog.current?.showModal()}
      >
        <Icon aria-hidden="true" />
        {temperature && <strong>{temperature}</strong>}
        <span className="jr-weather-city">{place?.name ?? 'Weather'}</span>
      </button>
      <dialog
        ref={dialog}
        className="jr-dialog jr-weather-dialog"
        data-tone="sky"
        aria-labelledby={titleId}
        onClose={() => {
          searchRequest.current?.abort()
          setSearchMessage('')
        }}
      >
        <header className="jr-dialog-header">
          <h2 id={titleId}>Weather</h2>
          <button type="button" className="jr-dialog-close" aria-label="Close weather" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </header>
        {place && (
          <div className="jr-weather-reading" aria-live="polite">
            <Icon aria-hidden="true" />
            <div>
              <strong>{place.name}</strong>
              <p>{weather ? `${temperature} · ${label}` : weatherError || 'Loading current weather…'}</p>
            </div>
          </div>
        )}
        <form className="jr-weather-search" onSubmit={(event) => void search(event)}>
          <label htmlFor={`${titleId}-city`}>{place ? 'Change city' : 'Choose a city'}</label>
          <div>
            <input
              id={`${titleId}-city`}
              type="search"
              placeholder="City name"
              autoComplete="off"
              required
              minLength={2}
              maxLength={80}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit">Search</button>
          </div>
        </form>
        {searchMessage && <p className="jr-weather-message" role="status">{searchMessage}</p>}
        {matches.length > 0 && (
          <ul className="jr-weather-results" aria-label="Matching cities">
            {matches.map((match) => (
              <li key={match.id}>
                <button type="button" onClick={() => selectPlace(match)}>
                  <strong>{match.name}</strong>
                  <small>{[match.admin1, match.country].filter(Boolean).join(', ')}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="jr-dialog-note">
          Weather by <a href={weatherAttributionUrl} target="_blank" rel="noreferrer">Open-Meteo · CC BY 4.0</a>. Temperatures rounded.
        </p>
      </dialog>
    </div>
  )
}
