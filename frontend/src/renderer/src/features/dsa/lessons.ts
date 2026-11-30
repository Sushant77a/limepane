import { ArrowDownUp, Columns3, GitMerge, Hash, Network, Route, Search, type LucideIcon } from 'lucide-react'
import { binarySearch, bubbleSort, slidingWindow, twoSum } from './arrayLessons'
import { breadthFirst } from './breadthFirst'
import { dijkstra } from './dijkstra'
import { mergeSort } from './mergeSort'
import type { Example, TileRole, Trace } from './trace'

export type Lesson = {
  id: string
  title: string
  Icon: LucideIcon
  summary: string
  pattern: RegExp
  unsupported?: RegExp
  sample: Example
  itemsLabel?: string
  parameterLabel?: string
  time: string
  space: string
  reasoning: string
  code: string[]
  legend: Partial<Record<TileRole, string>>
  run: (example: Example) => Trace
}

export const lessons: Lesson[] = [
  {
    id: 'binary', title: 'Binary search', Icon: Search,
    summary: 'Find a value in a sorted array by cutting the search range in half.',
    pattern: /\bbinary[- ]search\b|\b(?:find|locate|search)\b[\s\S]{0,140}\bsorted\b|\bsorted\b[\s\S]{0,140}\b(?:find|locate|search)\b/i,
    unsupported: /\b(?:rotated|(?:first|last) occurrence|insert(?:ion)? position|(?:lower|upper) bound)\b/i,
    sample: { items: '2, 5, 8, 12, 16, 23, 38', parameter: '23' }, parameterLabel: 'Target',
    time: 'O(log n)', space: 'O(1)', legend: { active: 'Middle value', done: 'Found', muted: 'Ruled out' }, run: binarySearch,
    reasoning: 'If the target exists, it stays within the current boundaries. Sorted order lets each comparison rule out half of the remaining indices.',
    code: [
      'left, right = 0, length(a) - 1',
      'while left <= right:',
      '  mid = floor((left + right) / 2)',
      '  if a[mid] == target: return mid',
      '  if a[mid] < target: left = mid + 1',
      '  else: right = mid - 1',
      'return -1',
    ],
  },
  {
    id: 'two-sum', title: 'Two Sum', Icon: Hash,
    summary: 'Use a map to find the earlier value that completes the target sum.',
    pattern: /\btwo[- ]sum\b|\b(?:two|pair of) (?:distinct )?(?:numbers|values|elements|indices|integers)\b[\s\S]{0,160}\b(?:sum|add up|add to|target)\b/i,
    sample: { items: '2, 7, 11, 15', parameter: '9' }, parameterLabel: 'Target',
    time: 'O(n) average', space: 'O(n)', legend: { active: 'Current value', marked: 'Seen earlier', done: 'Matching pair' }, run: twoSum,
    reasoning: 'Each map lookup checks all earlier values at once. Looking up the complement before inserting the current value keeps the two indices distinct.',
    code: [
      'seen = empty map',
      'for i, value in a:',
      '  needed = target - value',
      '  if needed in seen: return [seen[needed], i]',
      '  seen[value] = i',
      'return no pair',
    ],
  },
  {
    id: 'window', title: 'Sliding window', Icon: Columns3,
    summary: 'Find the largest sum of a fixed-length run of consecutive values.',
    pattern: /\bsliding[- ]window\b|\b(?:maximum|max|largest)\b[\s\S]{0,90}\b(?:sum|subarray)\b[\s\S]{0,90}\b(?:size|length|fixed|consecutive)\b/i,
    unsupported: /\b(?:longest (?:substring|subarray)|minimum (?:window|length|size)|sliding[- ]window maximum|maximum of each window)\b/i,
    sample: { items: '2, 1, 5, 1, 3, 2', parameter: '3' }, parameterLabel: 'Window size',
    time: 'O(n)', space: 'O(1)', legend: { active: 'Entering value', marked: 'In the window', done: 'Best window' }, run: slidingWindow,
    reasoning: 'Consecutive windows share all but their entering and leaving elements. Updating the running sum takes constant time per move, even when values are negative.',
    code: [
      'total = sum(a[0:k])',
      'best = total',
      'for end from k to length(a) - 1:',
      '  total += a[end] - a[end - k]',
      '  best = max(best, total)',
      'return best',
    ],
  },
  {
    id: 'bubble', title: 'Bubble sort', Icon: ArrowDownUp,
    summary: 'Swap out-of-order neighbors until the array is sorted.',
    pattern: /\bbubble[- ]sort\b|\bsort\b[\s\S]{0,110}\b(?:adjacent|neighboring)\b[\s\S]{0,60}\b(?:swap|elements|values)\b/i,
    sample: { items: '5, 1, 4, 2, 8', parameter: '' },
    time: 'O(n²) worst', space: 'O(1)', legend: { active: 'Compared neighbors', done: 'Final position' }, run: bubbleSort,
    reasoning: 'A pass pushes the largest remaining value to its final position. A pass with zero swaps means every adjacent pair is already in order.',
    code: [
      'for end from length(a) - 1 down to 1:',
      '  swapped = false',
      '  for i from 0 to end - 1:',
      '    if a[i] > a[i + 1]:',
      '      swap a[i], a[i + 1] and mark swapped',
      '  if not swapped: break',
      'return a',
    ],
  },
  {
    id: 'merge', title: 'Merge sort', Icon: GitMerge,
    summary: 'Split an array into smaller runs, then merge the runs in sorted order.',
    pattern: /\bmerge[- ]sort\b|\bsort\b[\s\S]{0,100}\b(?:divide and conquer|merge sorted (?:halves|runs))\b/i,
    sample: { items: '8, 3, 6, 3, 9, 1, 5', parameter: '' },
    time: 'O(n log n)', space: 'O(n)', legend: { active: 'Split point or merge candidate', marked: 'In this run', done: 'Merged run', muted: 'Set aside' }, run: mergeSort,
    reasoning: 'Each merge compares only the front of two sorted runs. Together, all the merges at one recursion level process n values, and splitting in half gives about log₂ n levels.',
    code: [
      'sort(start, end):',
      '  if end - start < 2: return',
      '  mid = floor((start + end) / 2)',
      '  sort(start, mid); sort(mid, end)',
      '  buffer = empty list',
      '  while both halves have values:',
      '    append the smaller front value to buffer',
      '  append leftovers and copy buffer to a[start:end]',
      'run sort(0, length(a)) and return a',
    ],
  },
  {
    id: 'bfs', title: 'Breadth-first search', Icon: Network,
    summary: 'Visit an undirected graph layer by layer using a queue.',
    pattern: /\b(?:bfs|breadth[- ]first|level[- ]order)\b/i,
    unsupported: /\bdirected\b/i,
    sample: { items: 'A-B, A-C, B-D, B-E, C-F, E-G', parameter: 'A' }, itemsLabel: 'Undirected edges', parameterLabel: 'Start node',
    time: 'O(V + E)', space: 'O(V)', legend: { active: 'Current node', marked: 'In the queue', done: 'Visited' }, run: breadthFirst,
    reasoning: 'A first-in, first-out queue finishes each distance layer before the next one. Marking nodes when they enter the queue keeps cycles from adding the same node twice.',
    code: [
      'queue = [start], seen = {start}',
      'order = empty list',
      'while queue is not empty:',
      '  node = remove front of queue and append to order',
      '  for neighbor of node:',
      '    if neighbor is not in seen:',
      '      mark it seen and append it to queue',
      'return order',
    ],
  },
  {
    id: 'dijkstra', title: 'Dijkstra’s algorithm', Icon: Route,
    summary: 'Find the cheapest routes from one node in a graph with nonnegative edge weights.',
    pattern: /\bdijkstra\b|\bshortest (?:paths?|routes?)\b[\s\S]{0,100}\bweighted\b|\bweighted\b[\s\S]{0,100}\bshortest (?:paths?|routes?)\b/i,
    unsupported: /\bdirected\b/i,
    sample: { items: 'A-B:5, A-C:1, C-B:2, C-D:6, B-D:1, D-E:2, B-E:7', parameter: 'A' },
    itemsLabel: 'Weighted undirected edges (A-B:5)', parameterLabel: 'Start node',
    time: 'O(V² + E)', space: 'O(V)', legend: { active: 'Current node', marked: 'Tentative distance', done: 'Final distance' }, run: dijkstra,
    reasoning: 'Every extension of a path costs zero or more. Once an unsettled node has the smallest tentative distance, going through another unsettled node cannot improve it. This lesson scans the nodes to choose the next one.',
    code: [
      'dist[node] = ∞ for every node',
      'dist[start] = 0',
      'while a reachable node is unsettled:',
      '  node = closest unsettled node',
      '  settle node',
      '  for each unsettled neighbor:',
      '    candidate = dist[node] + weight',
      '    keep the lower of dist[neighbor] and candidate',
      'return dist',
    ],
  },
]

export function matchQuestion(question: string) {
  const normalized = question.toLowerCase()
  const candidates = lessons.filter(({ unsupported }) => !unsupported?.test(question))
  const explicit = candidates.filter(({ title }) => normalized.includes(title.toLowerCase()))
  if (explicit.length === 1) return explicit[0]
  const matches = candidates.filter(({ pattern }) => pattern.test(question))
  return matches.length === 1 ? matches[0] : undefined
}

export function exampleFromQuestion(lesson: Lesson, question: string): Example {
  if (lesson.id === 'bfs' || lesson.id === 'dijkstra') {
    const edgePattern = lesson.id === 'dijkstra'
      ? /\bedges\s*[:=]\s*((?:[a-z\d]{1,4}\s*-\s*[a-z\d]{1,4}\s*:\s*-?\d{1,4}\s*,\s*)*[a-z\d]{1,4}\s*-\s*[a-z\d]{1,4}\s*:\s*-?\d{1,4})(?![a-z\d-])/i
      : /\bedges\s*[:=]\s*((?:[a-z\d]{1,4}\s*-\s*[a-z\d]{1,4}\s*,\s*)*[a-z\d]{1,4}\s*-\s*[a-z\d]{1,4})(?![a-z\d-])/i
    const edgeList = edgePattern.exec(question)?.[1]
    const start = /\b(?:start(?: node)?|source)\s*[:=]\s*([a-z\d]{1,4})\b/i.exec(question)?.[1]
    return {
      items: edgeList ?? lesson.sample.items,
      parameter: start ?? (edgeList ? edgeList.split('-')[0].trim() : lesson.sample.parameter),
    }
  }

  const items = /\b(?:nums|array|arr|values|input|example(?: input)?)\s*[:=]\s*\[([^\[\]]*)\]/i.exec(question)?.[1]
    ?? /\[([\s,\d-]+)\]/.exec(question)?.[1]
  const parameter = lesson.id === 'window'
    ? /\b(?:k|(?:window\s+)?size|length)\s*(?:[:=]|of)\s*(-?\d+)\b/i.exec(question)?.[1]
    : /\btarget(?:\s*[:=]|\s+is\b)\s*(-?\d+)\b/i.exec(question)?.[1]
  const searchedValue = lesson.id === 'binary' ? /\b(?:find|locate|search(?: for)?)\s+(-?\d+)\b/i.exec(question)?.[1] : undefined
  return {
    items: items ?? lesson.sample.items,
    parameter: parameter ?? searchedValue ?? (items ? '' : lesson.sample.parameter),
  }
}
