import { useEffect } from 'react'
import { Maximize, Minus, X } from 'lucide-react'

export function WindowControls({ name = 'Limepane', escapeExitsFullScreen = true }: { name?: string; escapeExitsFullScreen?: boolean }) {
  const controls = window.jarvisWindow

  useEffect(() => {
    if (!controls) return

    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return
      if (event.key === 'F11') {
        event.preventDefault()
        controls.control('toggle-fullscreen')
      }
      if (event.key === 'Escape' && escapeExitsFullScreen && !document.querySelector('dialog[open]')) {
        controls.control('exit-fullscreen')
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [controls, escapeExitsFullScreen])

  if (!controls) return null

  return (
    <div className="jr-window-controls" role="group" aria-label="Window controls">
      <button type="button" aria-label={`Minimize ${name}`} title="Minimize" onClick={() => controls.control('minimize')}>
        <Minus aria-hidden="true" />
      </button>
      <button type="button" aria-label="Toggle full screen" title="Toggle full screen (F11)" onClick={() => controls.control('toggle-fullscreen')}>
        <Maximize aria-hidden="true" />
      </button>
      <button type="button" aria-label={`Close ${name}`} title="Close" onClick={() => controls.control('close')}>
        <X aria-hidden="true" />
      </button>
    </div>
  )
}
