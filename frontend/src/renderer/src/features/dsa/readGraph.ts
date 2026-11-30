import type { Edge, Example, Step } from './trace'

export function readGraph({ items, parameter }: Example, weighted = false) {
  const edges: Edge[] = []
  const neighbors = new Map<string, Map<string, number>>()
  const pattern = weighted
    ? /^([a-z\d]{1,4})\s*-\s*([a-z\d]{1,4})\s*:\s*(-?\d{1,4})$/i
    : /^([a-z\d]{1,4})\s*-\s*([a-z\d]{1,4})$/i

  for (const part of items.trim().split(/\s*[,\n]\s*/)) {
    const pair = pattern.exec(part)
    if (!pair) {
      throw new Error(weighted
        ? 'Enter weighted edges like A-B:3, A-C:1. Use 1–4 letters or digits per node.'
        : 'Enter undirected edges like A-B, A-C, B-D. Use 1–4 letters or digits per node.')
    }
    const [, from, to, cost] = pair
    if (from === to) throw new Error('Connect two different nodes for each edge.')
    const weight = weighted ? Number(cost) : 1
    if (weight < 0) throw new Error('Dijkstra’s algorithm needs nonnegative edge weights.')

    if (!neighbors.has(from)) neighbors.set(from, new Map())
    if (!neighbors.has(to)) neighbors.set(to, new Map())
    const previous = neighbors.get(from)!.get(to)
    if (previous !== undefined) {
      if (previous !== weight) throw new Error(`Use a single weight for edge ${from}–${to}.`)
      continue
    }
    edges.push(weighted ? [from, to, weight] : [from, to])
    neighbors.get(from)!.set(to, weight)
    neighbors.get(to)!.set(from, weight)
  }

  if (neighbors.size > 12) throw new Error('Use at most 12 nodes so the graph fits on the board.')
  const start = parameter.trim()
  if (!neighbors.has(start)) throw new Error('Choose a start node that appears in the edge list.')
  return { edges, neighbors, start }
}

export function placeGraphLayers(steps: Step[], depth: Map<string, number>) {
  // Freeze the layout so nodes stay in place as the trace moves.
  const disconnected = Math.max(...depth.values()) + 1
  for (const step of steps) {
    for (const tile of step.tiles) tile.depth = depth.get(tile.id) ?? disconnected
  }
}

export function graphLayers(neighbors: Map<string, Map<string, number>>, start: string) {
  const depth = new Map([[start, 0]])
  const queue = [start]
  for (const node of queue) {
    const nextDepth = depth.get(node)! + 1
    for (const next of neighbors.get(node)!.keys()) {
      if (depth.has(next)) continue
      depth.set(next, nextDepth)
      queue.push(next)
    }
  }
  return depth
}
