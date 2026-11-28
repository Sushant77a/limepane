import { useId, type ReactNode, type RefObject } from 'react'
import { X } from 'lucide-react'

type AppDialogProps = {
  dialog: RefObject<HTMLDialogElement | null>
  title: string
  children: ReactNode
  className?: string
  tone?: 'sky' | 'teal' | 'violet' | 'rose' | 'copper' | 'mint'
  onClose?: () => void
}

export function AppDialog({ dialog, title, children, className, tone, onClose }: AppDialogProps) {
  const titleId = useId()

  return (
    <dialog ref={dialog} className={['jr-dialog', className].filter(Boolean).join(' ')} data-tone={tone} aria-labelledby={titleId} onClose={onClose}>
      <header className="jr-dialog-header">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="jr-dialog-close"
          aria-label={`Close ${title.toLowerCase()}`}
          onClick={() => dialog.current?.close()}
        >
          <X aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
