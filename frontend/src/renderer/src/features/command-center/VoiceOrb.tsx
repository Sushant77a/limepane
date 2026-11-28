import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createVoiceOrbScene } from './createVoiceOrbScene'
import { drawVoiceOrb } from './drawVoiceOrb'

const waveform = [3, 6, 8, 4, 9, 12, 8, 15, 19, 10, 17, 23, 13, 20, 15, 8, 13, 10, 6, 9, 5, 3]
const center = { x: 0, y: 0 }

type VoiceOrbProps = {
  active: boolean
  listening: boolean
  onActivate: () => void
}

export function VoiceOrb({ active, listening, onActivate }: VoiceOrbProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const webglRef = useRef<HTMLCanvasElement>(null)
  const fallbackRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef(center)
  const activeRef = useRef(active)
  const refresh = useRef<(() => void) | null>(null)
  const [mode, setMode] = useState<'webgl' | 'canvas'>('webgl')

  useEffect(() => {
    activeRef.current = active
    refresh.current?.()
  }, [active])

  useEffect(() => {
    const button = buttonRef.current
    const webgl = webglRef.current
    const fallback = fallbackRef.current
    if (!button || !webgl || !fallback) return

    const colors = getComputedStyle(button)
    const silver = colors.getPropertyValue('--orb').trim()
    const lime = colors.getPropertyValue('--accent').trim()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now()
    let frame = 0
    let lastPaint = 0
    let tiltX = 0
    let tiltY = 0
    let scene: ReturnType<typeof createVoiceOrbScene> | null = null

    try {
      scene = createVoiceOrbScene(webgl, silver, lime)
    } catch {
      // The same orb stays usable on machines that cannot initialize WebGL.
    }
    setMode(scene ? 'webgl' : 'canvas')

    const paint = (now: number) => {
      const seconds = motion.matches ? 0 : (now - start) / 1000
      const isActive = activeRef.current
      if (scene) {
        tiltX = motion.matches ? 0 : tiltX + (pointer.current.x - tiltX) * .075
        tiltY = motion.matches ? 0 : tiltY + (pointer.current.y - tiltY) * .075
        scene.draw({ seconds, active: isActive, pointerX: tiltX, pointerY: tiltY })
      } else {
        const energy = isActive ? 0.55 + Math.sin(seconds * 7) * .33 : 0
        drawVoiceOrb(fallback, silver, .65 + seconds * .65, energy)
      }
      lastPaint = now
    }

    const render = (now: number) => {
      if (scene || now - lastPaint >= 32) paint(now)
      frame = requestAnimationFrame(render)
    }

    const resize = () => {
      const { width, height } = button.getBoundingClientRect()
      if (width <= 0 || height <= 0) return
      const ratio = Math.min(window.devicePixelRatio, 2)
      if (scene) {
        scene.resize(width, height, ratio)
      } else {
        fallback.width = Math.round(width * ratio)
        fallback.height = Math.round(height * ratio)
      }
      paint(performance.now())
    }

    const updateMotion = () => {
      cancelAnimationFrame(frame)
      paint(performance.now())
      if (!motion.matches) frame = requestAnimationFrame(render)
    }

    const useFallback = () => {
      scene?.dispose()
      scene = null
      setMode('canvas')
      resize()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(button)
    window.addEventListener('resize', resize)
    motion.addEventListener('change', updateMotion)
    webgl.addEventListener('webglcontextlost', useFallback)
    refresh.current = () => paint(performance.now())
    resize()
    updateMotion()

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
      motion.removeEventListener('change', updateMotion)
      webgl.removeEventListener('webglcontextlost', useFallback)
      refresh.current = null
      cancelAnimationFrame(frame)
      scene?.dispose()
    }
  }, [])

  return (
    <div className="jr-visual">
      <button
        type="button"
        className="jr-core-button"
        ref={buttonRef}
        aria-label={listening ? 'Stop listening demo' : 'Start listening demo'}
        aria-pressed={listening}
        onClick={onActivate}
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse') return
          const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
          pointer.current = {
            x: (event.clientX - left) / width * 2 - 1,
            y: (event.clientY - top) / height * 2 - 1,
          }
        }}
        onPointerLeave={() => { pointer.current = center }}
      >
        <canvas ref={webglRef} hidden={mode !== 'webgl'} data-orb-renderer="webgl" aria-hidden="true" />
        <canvas ref={fallbackRef} hidden={mode !== 'canvas'} data-orb-renderer="canvas" aria-hidden="true" />
      </button>
      <div className="jr-wave" aria-hidden="true">
        {waveform.map((height, index) => (
          <span
            key={index}
            style={{ '--amplitude': `${height}px`, '--delay': `${index * -47}ms` } as CSSProperties}
          />
        ))}
      </div>
    </div>
  )
}
