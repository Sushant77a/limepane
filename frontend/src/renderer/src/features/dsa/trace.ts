export type TileRole = 'idle' | 'active' | 'marked' | 'done' | 'muted'

export type Tile = {
  id: string
  label: string
  detail?: string
  role: TileRole
  depth?: number
}

export type Edge = [from: string, to: string, weight?: number]
export type Fact = [label: string, value: string]

export type Step = {
  title: string
  detail: string
  line: number
  tiles: Tile[]
  facts: Fact[]
}

export type Example = { items: string; parameter: string }
export type Trace = { steps: Step[]; edges?: Edge[] }

export function arrayTiles(values: number[], role: (index: number) => TileRole = () => 'idle'): Tile[] {
  return values.map((value, index) => ({ id: String(index), label: String(value), detail: String(index), role: role(index) }))
}

export function readNumbers(input: string) {
  const parts = input.trim().replace(/^\[([\s\S]*)\]$/, '$1').trim().split(/\s*,\s*|\s+/)
  if (parts.length > 12 || parts.some((part) => !/^-?\d{1,5}$/.test(part))) {
    throw new Error('Enter 1–12 integers from −99,999 to 99,999, separated by commas.')
  }
  return parts.map(Number)
}

export function readInteger(input: string, label: string) {
  const value = input.trim()
  if (!/^-?\d{1,7}$/.test(value)) throw new Error(`Enter a whole number for ${label.toLowerCase()}.`)
  return Number(value)
}
