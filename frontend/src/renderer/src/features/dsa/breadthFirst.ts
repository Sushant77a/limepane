import { placeGraphLayers, readGraph } from './readGraph'
import type { Example, Step, Tile, Trace } from './trace'

export function breadthFirst(example: Example): Trace {
  const { edges, neighbors, start } = readGraph(example)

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
    line: 0,
    tiles: tiles(), facts: [['Queue', start], ['Visit order', 'Empty']],
  })
  while (queue.length > 0) {
    const current = queue.shift()!
    visited.push(current)
    const added: string[] = []
    for (const next of neighbors.get(current)!.keys()) {
      if (depth.has(next)) continue
      depth.set(next, depth.get(current)! + 1)
      queue.push(next)
      added.push(next)
    }
    steps.push({
      title: `Visit node ${current}`,
      line: added.length > 0 ? 6 : 3,
      detail: added.length > 0
        ? `Take ${current} from the front. Add its undiscovered neighbors (${added.join(', ')}) to the back.`
        : `Take ${current} from the front. Every neighbor is already discovered, so no node joins the queue.`,
      tiles: tiles(current),
      facts: [['Queue', queue.join(' → ') || 'Empty'], ['Visit order', visited.join(' → ')], ['Distance from start', String(depth.get(current))]],
    })
  }
  steps.push({
    title: 'The queue is empty', detail: `Breadth-first search visited every node reachable from ${start}, in order of distance from it.`,
    line: 7,
    tiles: tiles(), facts: [['Visit order', visited.join(' → ')]],
  })

  placeGraphLayers(steps, depth)
  return { steps, edges }
}
