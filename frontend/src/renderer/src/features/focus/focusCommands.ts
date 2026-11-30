import type { FocusTimerAction } from '../../../../shared/focusTimer'

type FocusCommand = FocusTimerAction | { type: 'open' } | { type: 'start-default' }

export function readFocusCommand(value: string): FocusCommand | null {
  const command = value.toLowerCase().replace(/[.!?]+$/, '').replace(/^please\s+/, '')
  if (/^(?:open |show )?focus (?:time|timer|mode)$/.test(command)) return { type: 'open' }

  const action = /^(pause|resume|reset) (?:the )?(?:focus (?:time|timer|mode)|timer)$/.exec(command)?.[1]
  if (action === 'pause' || action === 'resume' || action === 'reset') return { type: action }

  const prefixDuration = /^(?:start|set) (?:a )?(\d+)[ -]?(?:minutes?|mins?) (?:focus )?timer$/.exec(command)
  if (prefixDuration) return { type: 'start', minutes: Number(prefixDuration[1]) }

  const start = /^(?:start|set) (?:a |the )?(?:focus (?:time|timer|mode)|timer)(?: (?:for )?(\d+) ?(?:minutes?|mins?))?$/.exec(command)
  if (!start) return null
  return start[1] ? { type: 'start', minutes: Number(start[1]) } : { type: 'start-default' }
}
