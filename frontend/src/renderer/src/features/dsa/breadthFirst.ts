import type { Edge, Example, Step, Tile, Trace } from './trace'

export function breadthFirst({ items, parameter }: Example): Trace {
  const edges: Edge[] = []
  const neighbors = new Map<string, Set<string>>()
  for (const part of items.trim().split(/\s*[,\n]\s*/)) {
    const pair = /^([a-z\d]{1,4})\s*-\s*([a-z\d]{1,4})$/i.exec(part)
    if (!pair) throw new Error('Enter undirected edges like A-B, A-C, B-D. Use 1–4 letters or digits per node.')
    const [, from, to] = pair
    if (from === to) throw new Error('Connect two different nodes for each edge.')
    if (!neighbors.has(from)) neighbors.set(from, new Set())
    if (!neighbors.has(to)) neighbors.set(to, new Set())
    if (!neighbors.get(from)?.has(to)) edges.push([from, to])
    neighbors.get(from)?.add(to)
    neighbors.get(to)?.add(from)
  }
  if (neighbors.size > 12) throw new Error('Use at most 12 nodes so the graph fits on the board.')
  const start = parameter.trim()
  if (!neighbors.has(start)) throw new Error('Choose a start node that appears in the edge list.')

  const queue = [start]
  const visited: string[] = []
  const depth = new Map([[start, 0]])
  const steps: Step[] = []
  const tiles = (current?: string): Tile[] => [...neighbors.keys()].map((id) => ({
    id, label: id, depth: depth.get(id),
    role: id === current ? 'active' : queue.includes(id) ? 'marked' : visited.includes(id) ? 'done' : 'idle',
  }))
  steps.push({
    title: `Start at node ${start}`, detail: 'Add the start node to the queue. The front of the queue is always visited first.',
    tiles: tiles(), facts: [['Queue', start], ['Visit order', 'Empty']],
  })
  while (queue.length > 0) {
    const current = queue.shift()!
    visited.push(current)
    const added: string[] = []
    for (const next of neighbors.get(current) ?? []) {
      if (depth.has(next)) continue
      depth.set(next, depth.get(current)! + 1)
      queue.push(next)
      added.push(next)
    }
    steps.push({
      title: `Visit node ${current}`,
      detail: added.length > 0
        ? `Take ${current} from the front. Add its undiscovered neighbors (${added.join(', ')}) to the back.`
        : `Take ${current} from the front. Every neighbor is already discovered, so no node joins the queue.`,
      tiles: tiles(current),
      facts: [['Queue', queue.join(' → ') || 'Empty'], ['Visit order', visited.join(' → ')], ['Distance from start', String(depth.get(current))]],
    })
  }
  steps.push({
    title: 'The queue is empty', detail: `Breadth-first search visited every node reachable from ${start}, in order of distance from it.`,
    tiles: tiles(), facts: [['Visit order', visited.join(' → ')]],
  })

  // Keep nodes in the same positions during playback so only their roles change.
  const disconnected = Math.max(...depth.values()) + 1
  for (const step of steps) {
    for (const tile of step.tiles) tile.depth = depth.get(tile.id) ?? disconnected
  }
  return { steps, edges }
}
