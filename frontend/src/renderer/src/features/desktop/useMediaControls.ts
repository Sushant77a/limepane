import { useEffect, useRef, useState } from 'react'
import type { MediaAction } from '../../../../shared/desktopControls'
import { useDesktopStatus } from './useDesktopStatus'

export function useMediaControls(visible: boolean) {
  const volumeTimer = useRef<number | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [volumeDraft, setVolumeDraft] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const desktop = window.jarvisDesktop
  const { status, setStatus, error } = useDesktopStatus(visible && !busy, desktop?.mediaStatus)

  useEffect(() => () => window.clearTimeout(volumeTimer.current), [])

  async function apply(action: MediaAction) {
    if (!desktop) return
    setBusy(true)
    setActionError('')
    try {
      setStatus(await desktop.mediaAction(action))
    } catch {
      setActionError('Couldn’t apply the media control. Try again.')
    } finally {
      setBusy(false)
      if (action.type === 'volume') setVolumeDraft(null)
    }
  }

  function changeVolume(value: number) {
    setVolumeDraft(value)
    window.clearTimeout(volumeTimer.current)
    volumeTimer.current = window.setTimeout(() => void apply({ type: 'volume', value }), 150)
  }

  return {
    status,
    error: actionError || error,
    busy,
    controlsDisabled: busy || volumeDraft !== null,
    volume: volumeDraft ?? status?.audio?.volume ?? 0,
    apply,
    changeVolume,
    clearActionError: () => setActionError(''),
  }
}
