import { graphLayers, placeGraphLayers, readGraph } from './readGraph'
import type { Example, Step, Tile, Trace } from './trace'

export function dijkstra(example: Example): Trace {
  const { edges, neighbors, start } = readGraph(example, true)
  const nodes = [...neighbors.keys()]
  const distances = new Map(nodes.map((node) => [node, node === start ? 0 : Infinity]))
  const settled = new Set<string>()
  const steps: Step[] = []
  const distance = (node: string) => distances.get(node)!
  const label = (cost: number) => Number.isFinite(cost) ? String(cost) : '∞'
  const tiles = (active?: string): Tile[] => nodes.map((id) => ({
    id, label: id, detail: label(distance(id)),
    role: id === active ? 'active' : settled.has(id) ? 'done' : Number.isFinite(distance(id)) ? 'marked' : 'idle',
  }))

  steps.push({
    title: `Start at node ${start}`,
    detail: 'Set the start distance to 0. Every other distance is infinite until a route is found.',
    line: 1, tiles: tiles(), facts: [['Start node', start]],
  })

  while (settled.size < nodes.length) {
    let current: string | undefined
    let closest = Infinity
    for (const node of nodes) {
      if (!settled.has(node) && distance(node) < closest) {
        current = node
        closest = distance(node)
      }
    }
    if (current === undefined) break
    settled.add(current)
    steps.push({
      title: `Finalize distance to ${current}`,
      detail: 'This is the closest unsettled node. With nonnegative weights, any route through another unsettled node costs at least as much.',
      line: 4, tiles: tiles(current), facts: [['Shortest distance', String(closest)], ['Finalized', [...settled].join(', ')]],
    })
    for (const [next, weight] of neighbors.get(current)!) {
      if (settled.has(next)) continue
      const previous = distance(next)
      const candidate = closest + weight
      const improved = candidate < previous
      if (improved) distances.set(next, candidate)
      steps.push({
        title: improved ? `Improve the route to ${next}` : `Keep the best route to ${next}`,
        detail: improved
          ? `Going through ${current} costs ${closest} + ${weight} = ${candidate}. Save the lower tentative distance.`
          : `Going through ${current} costs ${candidate}. The current distance of ${previous} is already as low or lower.`,
        line: improved ? 7 : 6, tiles: tiles(next),
        facts: [['Edge', `${current}–${next}`], ['Previous distance', label(previous)], ['Candidate distance', String(candidate)]],
      })
    }
  }

  steps.push({
    title: 'Shortest distances from the start',
    detail: 'Every reachable node has a final shortest distance. Any unreachable node keeps its infinite distance.',
    line: 8, tiles: tiles(),
    facts: [['Distances', nodes.map((node) => `${node}: ${label(distance(node))}`).join(', ')]],
  })
  placeGraphLayers(steps, graphLayers(neighbors, start))
  return { steps, edges }
}
