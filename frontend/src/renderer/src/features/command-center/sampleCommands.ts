import { CalendarPlus, Sun, Terminal } from 'lucide-react'

export const sampleCommands = [
  {
    title: 'Daily briefing',
    shortcut: 'Briefing',
    command: 'Give me a daily briefing',
    reply: 'You have a project check-in at 11:00 AM.',
    match: /\bbriefing\b/,
    Icon: Sun,
  },
  {
    title: 'Calendar',
    shortcut: 'Calendar',
    command: 'Add a focus block',
    reply: 'Limepane would ask you to confirm the time before adding a focus block.',
    match: /\b(calendar|focus block)\b/,
    Icon: CalendarPlus,
  },
  {
    title: 'Open VS Code',
    command: 'Open VS Code',
    reply: 'Limepane would open VS Code and show the result in Activity.',
    match: /\bopen (vs ?code|visual studio code)\b/,
    Icon: Terminal,
  },
]
