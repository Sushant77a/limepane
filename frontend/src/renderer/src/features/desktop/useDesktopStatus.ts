import { useEffect, useState } from 'react'

export function useDesktopStatus<T>(open: boolean, read: (() => Promise<T>) | undefined) {
  const [status, setStatus] = useState<T | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !read) return

    let closed = false
    let timer: number | undefined

    const refresh = async () => {
      try {
        const next = await read()
        if (closed) return
        setStatus(next)
        setError('')
      } catch {
        if (closed) return
        setError('Couldn’t refresh desktop status.')
      }
      timer = window.setTimeout(refresh, 2500)
    }

    void refresh()
    return () => {
      closed = true
      window.clearTimeout(timer)
    }
  }, [open, read])

  return { status, setStatus, error: open && !read ? 'Open the Limepane desktop app to use these controls.' : error }
}
