import { lazy, Suspense, useId, useRef, useState } from 'react'
import { Boxes, X } from 'lucide-react'
import './dsa.css'

const DsaStudio = lazy(() => import('./DsaStudio'))

export function DsaLauncher() {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => {
        dialog.current?.showModal()
        setOpen(true)
      }}><Boxes aria-hidden="true" /> DSA Understander</button>
      <dialog ref={dialog} className="dsa-dialog" aria-labelledby={titleId} onClose={() => {
        if (!dialog.current?.open) setOpen(false)
      }}>
        <header className="dsa-header">
          <div className="dsa-heading">
            <span className="dsa-mark"><Boxes aria-hidden="true" /></span>
            <h2 id={titleId}>DSA Understander</h2>
          </div>
          <button type="button" className="dsa-icon-button" aria-label="Close DSA Understander" title="Close" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </header>
        {open && <Suspense fallback={<p className="dsa-loading" role="status">Opening the workspace…</p>}><DsaStudio /></Suspense>}
      </dialog>
    </>
  )
}
