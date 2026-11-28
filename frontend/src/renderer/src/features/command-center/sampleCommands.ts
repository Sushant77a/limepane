import { CalendarPlus, Sun, Terminal, Timer } from 'lucide-react'

export const sampleCommands = [
  {
    title: 'Daily briefing',
    shortcut: 'Briefing',
    command: 'Give me a daily briefing',
    reply: 'You have a project check-in at 11:00 AM and focus time at 2:30 PM.',
    match: /\bbriefing\b/,
    Icon: Sun,
  },
  {
    title: 'Focus timer',
    shortcut: 'Focus timer',
    command: 'Set a 25-minute timer',
    reply: 'A focus timer would start here.',
    match: /\btimer\b/,
    Icon: Timer,
  },
  {
    title: 'Calendar',
    shortcut: 'Calendar',
    command: 'Add a focus block',
    reply: 'Jarvis would ask you to confirm the time before adding a focus block.',
    match: /\b(calendar|focus block)\b/,
    Icon: CalendarPlus,
  },
  {
    title: 'Open VS Code',
    command: 'Open VS Code',
    reply: 'Jarvis would open VS Code and show the result in Activity.',
    match: /\bopen (vs ?code|visual studio code)\b/,
    Icon: Terminal,
  },
]
