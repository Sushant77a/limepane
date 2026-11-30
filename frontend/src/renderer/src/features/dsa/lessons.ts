import { ArrowDownUp, Columns3, Hash, Network, Search, type LucideIcon } from 'lucide-react'
import { binarySearch, bubbleSort, slidingWindow, twoSum } from './arrayLessons'
import { breadthFirst } from './breadthFirst'
import type { Example, TileRole, Trace } from './trace'

export type Lesson = {
  id: string
  title: string
  Icon: LucideIcon
  summary: string
  pattern: RegExp
  unsupported?: RegExp
  sample: Example
  parameterLabel?: string
  time: string
  space: string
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
  },
  {
    id: 'two-sum', title: 'Two Sum', Icon: Hash,
    summary: 'Use a map to find the earlier value that completes the target sum.',
    pattern: /\btwo[- ]sum\b|\b(?:two|pair of) (?:distinct )?(?:numbers|values|elements|indices|integers)\b[\s\S]{0,160}\b(?:sum|add up|add to|target)\b/i,
    sample: { items: '2, 7, 11, 15', parameter: '9' }, parameterLabel: 'Target',
    time: 'O(n) average', space: 'O(n)', legend: { active: 'Current value', marked: 'Seen earlier', done: 'Matching pair' }, run: twoSum,
  },
  {
    id: 'window', title: 'Sliding window', Icon: Columns3,
    summary: 'Find the largest sum of a fixed-length run of consecutive values.',
    pattern: /\bsliding[- ]window\b|\b(?:maximum|max|largest)\b[\s\S]{0,90}\b(?:sum|subarray)\b[\s\S]{0,90}\b(?:size|length|fixed|consecutive)\b/i,
    unsupported: /\b(?:longest (?:substring|subarray)|minimum (?:window|length|size)|sliding[- ]window maximum|maximum of each window)\b/i,
    sample: { items: '2, 1, 5, 1, 3, 2', parameter: '3' }, parameterLabel: 'Window size',
    time: 'O(n)', space: 'O(1)', legend: { active: 'Entering value', marked: 'In the window', done: 'Best window' }, run: slidingWindow,
  },
  {
    id: 'bubble', title: 'Bubble sort', Icon: ArrowDownUp,
    summary: 'Swap out-of-order neighbors until the array is sorted.',
    pattern: /\bbubble[- ]sort\b|\bsort\b[\s\S]{0,110}\b(?:adjacent|neighboring)\b[\s\S]{0,60}\b(?:swap|elements|values)\b/i,
    sample: { items: '5, 1, 4, 2, 8', parameter: '' },
    time: 'O(n²) worst', space: 'O(1)', legend: { active: 'Compared neighbors', done: 'Final position' }, run: bubbleSort,
  },
  {
    id: 'bfs', title: 'Breadth-first search', Icon: Network,
    summary: 'Visit an undirected graph layer by layer using a queue.',
    pattern: /\b(?:bfs|breadth[- ]first|level[- ]order)\b/i,
    unsupported: /\bdirected\b/i,
    sample: { items: 'A-B, A-C, B-D, B-E, C-F, E-G', parameter: 'A' }, parameterLabel: 'Start node',
    time: 'O(V + E)', space: 'O(V)', legend: { active: 'Current node', marked: 'In the queue', done: 'Visited' }, run: breadthFirst,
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
  if (lesson.id === 'bfs') {
    const edgeList = /\bedges\s*[:=]\s*((?:[a-z\d]{1,4}\s*-\s*[a-z\d]{1,4}\s*,\s*)*[a-z\d]{1,4}\s*-\s*[a-z\d]{1,4})(?![a-z\d-])/i.exec(question)?.[1]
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
