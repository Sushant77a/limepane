export type WeatherPlace = {
  id: number
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
}

export type CurrentWeather = {
  temperature: number
  code: number
  isDay: boolean
}

export function isWeatherPlace(value: unknown): value is WeatherPlace {
  if (!value || typeof value !== 'object') return false
  const place = value as Partial<WeatherPlace>
  return Number.isInteger(place.id)
    && typeof place.name === 'string' && place.name.length > 0
    && typeof place.latitude === 'number' && Math.abs(place.latitude) <= 90
    && typeof place.longitude === 'number' && Math.abs(place.longitude) <= 180
    && (place.admin1 === undefined || typeof place.admin1 === 'string')
    && (place.country === undefined || typeof place.country === 'string')
}

async function getJson<T>(url: URL, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok) throw new Error(`Weather service returned HTTP ${response.status}`)
  return response.json() as Promise<T>
}

export async function findWeatherPlaces(query: string, signal: AbortSignal): Promise<WeatherPlace[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: query, count: '5', language: 'en' }).toString()
  const result = await getJson<{ results?: unknown }>(url, signal)
  return Array.isArray(result?.results) ? result.results.filter(isWeatherPlace) : []
}

export async function readWeather(place: WeatherPlace, signal: AbortSignal): Promise<CurrentWeather> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'temperature_2m,weather_code,is_day',
    temperature_unit: 'celsius',
  }).toString()

  const result = await getJson<{
    current?: { temperature_2m?: number; weather_code?: number; is_day?: number }
  }>(url, signal)
  const current = result?.current
  if (typeof current?.temperature_2m !== 'number' || !Number.isFinite(current.temperature_2m)
    || typeof current.weather_code !== 'number' || !Number.isFinite(current.weather_code)) {
    throw new Error('The weather service returned an incomplete reading.')
  }

  return {
    temperature: Math.round(current.temperature_2m),
    code: current.weather_code,
    isDay: current.is_day === 1,
  }
}
