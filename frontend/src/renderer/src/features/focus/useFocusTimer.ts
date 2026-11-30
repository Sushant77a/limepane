import { useEffect, useRef, useState } from 'react'
import type { FocusTimerAction, FocusTimerState } from '../../../../shared/focusTimer'

export function useFocusTimer() {
  const api = window.jarvisFocusTimer
  const [state, setState] = useState<FocusTimerState | null>(null)
  const [error, setError] = useState(api ? '' : 'Open the Limepane desktop app to use Focus Time.')
  const [busy, setBusy] = useState(false)
  const applying = useRef(false)

  useEffect(() => {
    if (!api) return
    let active = true
    let receivedUpdate = false
    const unsubscribe = api.subscribe((next) => {
      receivedUpdate = true
      setState(next)
      setError('')
    })
    void api.read().then((next) => {
      if (active && !receivedUpdate) setState(next)
    }).catch(() => {
      if (active && !receivedUpdate) setError('Couldn’t load Focus Time. Reopen Limepane to try again.')
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [api])

  async function apply(action: FocusTimerAction) {
    if (!api || applying.current) return null
    applying.current = true
    setBusy(true)
    setError('')
    try {
      return await api.apply(action)
    } catch {
      setError('Couldn’t update the timer. Try again.')
      return null
    } finally {
      applying.current = false
      setBusy(false)
    }
  }

  return { state, error, busy, apply }
}
