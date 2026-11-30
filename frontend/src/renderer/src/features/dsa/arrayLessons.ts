import { arrayTiles, readInteger, readNumbers, type Example, type Fact, type Step, type Trace } from './trace'

export function binarySearch({ items, parameter }: Example): Trace {
  const values = readNumbers(items)
  const target = readInteger(parameter, 'Target')
  if (values.some((value, index) => index > 0 && value < values[index - 1])) {
    throw new Error('Binary search needs values in ascending order.')
  }

  const steps: Step[] = []
  let left = 0
  let right = values.length - 1
  while (left <= right) {
    const mid = Math.floor((left + right) / 2)
    const value = values[mid]
    const direction = value < target ? 'right' : 'left'
    const found = value === target
    steps.push({
      title: found ? `Found ${target} at index ${mid}` : `Check the middle value ${value}`,
      line: found ? 3 : direction === 'right' ? 4 : 5,
      detail: found
        ? `The middle value equals ${target}. Return index ${mid}.`
        : `${value} is ${value < target ? 'smaller' : 'larger'} than ${target}. In a sorted array, the target can only be to the ${direction} of index ${mid}.`,
      tiles: arrayTiles(values, (index) => {
        if (index === mid) return found ? 'done' : 'active'
        return index < left || index > right || found ? 'muted' : 'idle'
      }),
      facts: [['Target', String(target)], ['Search range', `${left}–${right}`], ['Middle index', String(mid)]],
    })
    if (found) return { steps }
    if (direction === 'right') left = mid + 1
    else right = mid - 1
  }
  steps.push({
    title: 'The target is absent',
    line: 6,
    detail: 'The search range is empty. Return −1 to indicate that no index matched.',
    tiles: arrayTiles(values, () => 'muted'),
    facts: [['Target', String(target)], ['Result', '−1']],
  })
  return { steps }
}

export function twoSum({ items, parameter }: Example): Trace {
  const values = readNumbers(items)
  const target = readInteger(parameter, 'Target')
  const seen = new Map<number, number>()
  const steps: Step[] = []

  for (const [index, value] of values.entries()) {
    const needed = target - value
    const partner = seen.get(needed)
    const facts: Fact[] = [
      ['Target', String(target)], ['Needed partner', String(needed)],
      ['Map before this step', [...seen].map(([number, position]) => `${number} → ${position}`).join(', ') || 'Empty'],
    ]
    steps.push({
      title: partner === undefined ? `Looking for ${needed}` : `Found a pair that sums to ${target}`,
      line: partner === undefined ? 4 : 3,
      detail: partner === undefined
        ? `${target} − ${value} = ${needed}. The map has no ${needed} yet, so store ${value} at index ${index} and move on.`
        : `The map already contains ${needed} at index ${partner}. Return [${partner}, ${index}].`,
      tiles: arrayTiles(values, (position) => {
        if (partner !== undefined) return position === index || position === partner ? 'done' : 'muted'
        if (position === index) return 'active'
        return position < index ? 'marked' : 'idle'
      }),
      facts,
    })
    if (partner !== undefined) return { steps }
    seen.set(value, index)
  }
  steps.push({
    title: 'No pair found', detail: 'Every value was checked against the earlier values. No two distinct indices add up to the target.',
    line: 5,
    tiles: arrayTiles(values, () => 'muted'), facts: [['Target', String(target)]],
  })
  return { steps }
}

export function bubbleSort({ items }: Example): Trace {
  const values = readNumbers(items)
  const steps: Step[] = []

  for (let end = values.length - 1; end > 0; end--) {
    let swapped = false
    for (let index = 0; index < end; index++) {
      const first = values[index]
      const second = values[index + 1]
      const tiles = () => arrayTiles(values, (position) => {
        if (position > end) return 'done'
        return position === index || position === index + 1 ? 'active' : 'idle'
      })
      const facts: Fact[] = [['Compared indices', `${index}, ${index + 1}`], ['Locked positions', String(values.length - end - 1)]]
      steps.push({
        title: `Compare ${first} and ${second}`,
        line: 3,
        detail: first > second ? `${first} is larger and comes first. Swap these neighbors.` : 'These neighbors are already in order. Move one position to the right.',
        tiles: tiles(), facts,
      })
      if (first > second) {
        values[index] = second
        values[index + 1] = first
        swapped = true
        steps.push({ title: `Move ${first} one place right`, detail: 'The larger value moves toward its final position.', line: 4, tiles: tiles(), facts })
      }
    }
    if (!swapped) break
    steps.push({
      title: `${values[end]} is in its final position`,
      line: 0,
      detail: 'This pass moved the largest remaining value to the end of the unsorted part. The next pass stops one position earlier.',
      tiles: arrayTiles(values, (position) => position >= end ? 'done' : 'idle'),
      facts: [['Locked positions', String(values.length - end)]],
    })
  }
  steps.push({
    title: 'The array is sorted', detail: 'Every value is less than or equal to the value after it.',
    line: 6,
    tiles: arrayTiles(values, () => 'done'), facts: [['Result', `[${values.join(', ')}]`]],
  })
  return { steps }
}

export function slidingWindow({ items, parameter }: Example): Trace {
  const values = readNumbers(items)
  const size = readInteger(parameter, 'Window size')
  if (size < 1 || size > values.length) throw new Error(`Choose a window size from 1 to ${values.length}.`)

  const steps: Step[] = []
  let sum = values.slice(0, size).reduce((total, value) => total + value, 0)
  let best = sum
  let bestStart = 0
  for (let start = 0; start <= values.length - size; start++) {
    const end = start + size - 1
    const outgoing = values[start - 1]
    if (start > 0) sum += values[end] - outgoing
    if (sum > best) {
      best = sum
      bestStart = start
    }
    steps.push({
      title: start === 0 ? 'Add up the first window' : 'Slide the window one place right',
      line: start === 0 ? 0 : 3,
      detail: start === 0
        ? `Add the first ${size} values. Keep this sum as the best so far.`
        : `Remove ${outgoing} from the old sum and add ${values[end]}. This gives the new sum using two operations.`,
      tiles: arrayTiles(values, (position) => {
        if (start > 0 && position === end) return 'active'
        return position >= start && position <= end ? 'marked' : 'muted'
      }),
      facts: [['Window indices', `${start}–${end}`], ['Current sum', String(sum)], ['Best sum', String(best)]],
    })
  }
  steps.push({
    title: `The maximum sum is ${best}`,
    line: 5,
    detail: `The first best window starts at index ${bestStart} and contains ${size} ${size === 1 ? 'value' : 'values'}. Every possible window was checked.`,
    tiles: arrayTiles(values, (position) => position >= bestStart && position < bestStart + size ? 'done' : 'muted'),
    facts: [['Best sum', String(best)], ['Window starts at index', String(bestStart)]],
  })
  return { steps }
}
