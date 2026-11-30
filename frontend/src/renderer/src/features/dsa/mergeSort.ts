import { arrayTiles, readNumbers, type Example, type Step, type Trace } from './trace'

export function mergeSort({ items }: Example): Trace {
  const values = readNumbers(items)
  const steps: Step[] = []

  function sort(start: number, end: number) {
    if (end - start < 2) return
    const mid = Math.floor((start + end) / 2)
    const range = `${start}–${end - 1}`
    steps.push({
      title: `Split indices ${range}`,
      detail: `Split before index ${mid}. Sort each half recursively before merging them.`,
      line: 2,
      tiles: arrayTiles(values, (index) => index === mid ? 'active' : index >= start && index < end ? 'marked' : 'muted'),
      facts: [['Left half', `${start}–${mid - 1}`], ['Right half', `${mid}–${end - 1}`]],
    })
    sort(start, mid)
    sort(mid, end)

    const buffer: number[] = []
    let left = start
    let right = mid
    while (left < mid && right < end) {
      const first = values[left]
      const second = values[right]
      const takeLeft = first <= second
      buffer.push(takeLeft ? first : second)
      steps.push({
        title: `Take ${buffer.at(-1)} from the ${takeLeft ? 'left' : 'right'} half`,
        detail: first === second
          ? 'Take the left value first on a tie. Equal elements keep their original order.'
          : `Compare ${first} and ${second}. Each half is already sorted, so the smaller front value comes next.`,
        line: 6,
        tiles: arrayTiles(values, (index) => {
          if (index === left || index === right) return 'active'
          return (index > left && index < mid) || (index > right && index < end) ? 'marked' : 'muted'
        }),
        facts: [['Merge range', range], ['Buffer', buffer.join(', ')]],
      })
      if (takeLeft) left++
      else right++
    }
    const remaining = values.slice(left, mid).concat(values.slice(right, end))
    buffer.push(...remaining)
    values.splice(start, end - start, ...buffer)
    steps.push({
      title: `Finish merging indices ${range}`,
      detail: `Append the remaining values (${remaining.join(', ')}) in order, then copy the buffer back to the array.`,
      line: 7,
      tiles: arrayTiles(values, (index) => index >= start && index < end ? 'done' : 'muted'),
      facts: [['Merged run', buffer.join(', ')]],
    })
  }

  sort(0, values.length)
  steps.push({
    title: 'The array is sorted',
    detail: 'Every merge builds one sorted run. The last run covers the entire array.',
    line: 8,
    tiles: arrayTiles(values, () => 'done'),
    facts: [['Result', `[${values.join(', ')}]`]],
  })
  return { steps }
}
