import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, Search } from 'lucide-react'
import { AppDialog } from '../../components/AppDialog'
import './preview.css'

export function QuickSummon({ onSubmit, maxLength }: { onSubmit: (command: string) => void; maxLength: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [command, setCommand] = useState('')

  function openSummon() {
    if (document.querySelector('dialog[open]')) return
    dialog.current?.showModal()
    input.current?.focus()
  }

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || !event.ctrlKey || event.key.toLowerCase() !== 'k') return
      if (document.querySelector('dialog[open]')) return
      event.preventDefault()
      openSummon()
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = command.trim()
    if (!value) return
    dialog.current?.close()
    setCommand('')
    onSubmit(value)
  }

  return (
    <>
      <button
        type="button"
        className="jr-settings-trigger jr-summon-trigger"
        aria-label="Quick summon"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K"
        title="Quick summon (Ctrl+K)"
        onClick={openSummon}
      >
        <Search aria-hidden="true" />
        <span>Quick summon</span>
      </button>
      <AppDialog dialog={dialog} title="Quick summon">
        <form className="jr-preview-form" onSubmit={submit}>
          <label className="jr-preview-field">
            Quick command
            <input
              ref={input}
              placeholder="Type a command…"
              maxLength={maxLength}
              required
              value={command}
              onChange={(event) => setCommand(event.target.value)}
            />
          </label>
          <button type="submit" className="jr-preview-submit"><ArrowUp aria-hidden="true" /> Send</button>
        </form>
        <p className="jr-dialog-note">Press <kbd>Ctrl</kbd> + <kbd>K</kbd> while Limepane is focused.</p>
      </AppDialog>
    </>
  )
}
