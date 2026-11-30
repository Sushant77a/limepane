import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import type { TerminalFolder } from '../../../../shared/terminalWorkspace'
import '@xterm/xterm/css/xterm.css'

type Props = {
  id: string
  groupId: string
  title: string
  visible: boolean
  focused: boolean
  focusRequest: number
  onFolder: (id: string, folder: TerminalFolder) => void
  onEnded: (id: string) => void
  onTitle: (id: string, title: string) => void
}

function displayTitle(value: string) {
  const text = value.slice(0, 512)
    .replace(/[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
  return Array.from(text).slice(0, 120).join('')
}

export default function TerminalSession({ id, groupId, title, visible, focused, focusRequest, onFolder, onEnded, onTitle }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<Terminal | null>(null)
  const api = window.jarvisTerminal

  useEffect(() => {
    const node = host.current
    if (!api || !node) return

    const terminal = new Terminal({
      cursorStyle: 'bar',
      cursorInactiveStyle: 'outline',
      fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
      fontSize: 13,
      lineHeight: 1.25,
      scrollback: 3000,
      disableStdin: true,
      allowTransparency: true,
      theme: {
        background: '#00000000',
        foreground: '#e9f0f1',
        cursor: '#6ddfce',
        selectionBackground: '#315854',
        brightBlack: '#8c9a9e',
      },
    })
    const fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(node)
    instance.current = terminal

    let mounted = true
    let started = false
    let ended = false
    let currentTitle = ''
    const fitToHost = () => {
      if (node.clientWidth && node.clientHeight) fit.fit()
    }
    const observer = new ResizeObserver(fitToHost)
    observer.observe(node)

    const unsubscribe = api.subscribe(id, (event) => {
      if (event.type === 'output') {
        terminal.write(event.data, () => api.acknowledge(id))
      } else {
        ended = true
        onEnded(id)
        terminal.writeln(`\r\nShell exited (code ${event.code}). Open a new terminal to start another shell.`)
        terminal.options.disableStdin = true
      }
    })
    terminal.onData((data) => api.write(id, data))
    terminal.onBinary((data) => api.write(id, data, true))
    terminal.onResize((size) => api.resize(id, size))
    terminal.onTitleChange((value) => {
      const next = displayTitle(value)
      if (next === currentTitle) return
      currentTitle = next
      onTitle(id, next)
    })
    terminal.attachCustomKeyEventHandler((event) => {
      const key = event.key.toUpperCase()
      if (!event.ctrlKey || !event.shiftKey || (key !== 'C' && key !== 'V')) return true

      event.preventDefault()
      if (event.type === 'keydown') {
        if (key === 'C') {
          const text = terminal.getSelection()
          if (text) void window.jarvisWorkspace?.copyText(text).catch(() => undefined)
        } else {
          void api.paste().then((text) => {
            if (mounted && text) terminal.paste(text)
          }).catch(() => undefined)
        }
      }
      return false
    })

    // Defer spawning so React's development cleanup can discard the first mount.
    const startFrame = requestAnimationFrame(() => {
      fitToHost()
      started = true
      void api.start(id, groupId, { cols: terminal.cols, rows: terminal.rows }).then((folder) => {
        if (!mounted) return
        if (!ended) terminal.options.disableStdin = false
        onFolder(id, folder)
      }).catch(() => {
        if (!mounted) return
        onEnded(id)
        terminal.writeln('Couldn’t start this shell. Check the start folder and open a new terminal.')
        terminal.options.disableStdin = true
      })
    })
    return () => {
      mounted = false
      cancelAnimationFrame(startFrame)
      observer.disconnect()
      unsubscribe()
      instance.current = null
      terminal.dispose()
      if (started) void api.close(id).catch(() => undefined)
    }
  }, [api, id, groupId, onFolder, onEnded, onTitle])

  useEffect(() => {
    if (focused) instance.current?.focus()
  }, [focused, focusRequest])

  return <div className="jr-terminal-session" role="region" aria-label={title} hidden={!visible} ref={host} />
}
