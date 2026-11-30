import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Bookmark, Check, Minus, Search } from 'lucide-react'
import type { Edge, Tile, TileRole } from './trace'

export const roleIcons = { active: Search, marked: Bookmark, done: Check, muted: Minus }

const spacing = 94

function placeTiles(tiles: Tile[], compact: boolean, graph: boolean) {
  const columns = compact ? 4 : 8
  const groups = new Map<number, Tile[]>()
  if (graph) {
    for (const tile of tiles) {
      const depth = tile.depth ?? 0
      const row = groups.get(depth) ?? []
      row.push(tile)
      groups.set(depth, row)
    }
  }

  let rows = [...groups].sort(([left], [right]) => left - right).map(([, row]) => row)
  if (!graph || rows.length > 4 || rows.some((row) => row.length > columns)) {
    const ordered = graph ? rows.flat() : tiles
    const rowLength = Math.ceil(ordered.length / Math.ceil(ordered.length / columns))
    rows = []
    for (let start = 0; start < ordered.length; start += rowLength) {
      const row = ordered.slice(start, start + rowLength)
      rows.push(graph && rows.length % 2 ? row.reverse() : row)
    }
  }

  const width = Math.max(...rows.map((row) => row.length)) * spacing
  const height = rows.length * spacing
  const positions = rows.flatMap((row, y) => row.map((tile, x) => ({
    tile,
    left: width / 2 + (x - (row.length - 1) / 2) * spacing,
    top: y * spacing + spacing / 2,
  })))

  return { width, height, positions }
}

export function LogicBoard({ tiles, edges, flat, legend }: {
  tiles: Tile[]
  edges?: Edge[]
  flat: boolean
  legend: Partial<Record<TileRole, string>>
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 700, height: 330 })

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const { width, height, positions } = placeTiles(tiles, size.width < 575, !!edges)
  const scale = Math.min(1.65, (size.width - 30) / (width + height * .22), (size.height - 44) / (height + width * .18))
  const location = new Map(positions.map((position) => [position.tile.id, position]))
  const summary = tiles.map((tile) => {
    const where = tile.detail === undefined ? '' : edges ? `, distance ${tile.detail}` : ` at index ${tile.detail}`
    const state = legend[tile.role]
    return `${tile.label}${where}${state ? ` (${state})` : ''}`
  }).join(', ')
  const connections = edges?.map(([from, to, weight]) => (
    `${from} to ${to}${weight === undefined ? '' : ` with weight ${weight}`}`
  )).join(', ')

  return (
    <div ref={viewport} className="dsa-viewport" data-flat={flat} role="img" aria-label={connections ? `${summary}. Edges: ${connections}.` : summary}>
      <div className="dsa-board" style={{ width, height, '--board-scale': scale } as CSSProperties} aria-hidden="true">
        <div className="dsa-board-base" />
        {edges?.map(([from, to, weight]) => {
          const source = location.get(from)!
          const destination = location.get(to)!
          const x = destination.left - source.left
          const y = destination.top - source.top
          return (
            <Fragment key={JSON.stringify([from, to])}>
              <span className="dsa-edge" style={{
                left: source.left, top: source.top, width: Math.hypot(x, y), transform: `rotate(${Math.atan2(y, x)}rad)`,
              }} />
              {weight !== undefined && (
                <span className="dsa-edge-weight" style={{ left: source.left + x / 2, top: source.top + y / 2 }}>{weight}</span>
              )}
            </Fragment>
          )
        })}
        {positions.map(({ tile, left, top }) => {
          const Icon = tile.role === 'idle' ? undefined : roleIcons[tile.role]
          return (
            <div className="dsa-tile" key={tile.id} style={{ left, top }} data-role={tile.role} data-graph={!!edges}>
              <div className="dsa-tile-top">
                <span data-long={tile.label.length > 4}>{tile.label}</span>
                {edges && tile.detail !== undefined && <span className="dsa-tile-distance">{tile.detail}</span>}
                {Icon && <Icon className="dsa-tile-icon" aria-hidden="true" />}
              </div>
              <span className="dsa-tile-front" />
              <span className="dsa-tile-side" />
              {!edges && tile.detail !== undefined && <span className="dsa-tile-index">{tile.detail}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
