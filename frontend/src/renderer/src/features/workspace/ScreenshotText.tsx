import { useRef, useState } from 'react'
import { Clipboard, Copy, Image, ScanText } from 'lucide-react'
import type { ImageSource } from '../../../../shared/workspaceTools'
import { AppDialog } from '../../components/AppDialog'

export function ScreenshotText() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const workspace = window.jarvisWorkspace

  async function read(source: ImageSource) {
    if (!workspace || busy) return
    setBusy(true)
    setStatus('Reading screenshot…')
    try {
      const result = await workspace.screenshotText(source)
      if (result !== null) setText(result)
      setStatus(result === '' ? 'No readable English text found in this image.' : '')
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      const detail = /^Error invoking remote method '[^']+': Error: (.+)$/.exec(message)?.[1]
      setStatus(detail || 'Couldn’t read the screenshot. Try a PNG or JPEG with clear text.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    if (!workspace) return
    try {
      await workspace.copyText(text)
      setStatus('Text copied.')
    } catch {
      setStatus('Couldn’t copy the text.')
    }
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <ScanText aria-hidden="true" /> Screenshot to text
      </button>
      <AppDialog dialog={dialog} title="Screenshot to text" tone="violet">
        <div className="jr-workspace-content">
          {workspace ? (
            <>
              <div className="jr-ocr-buttons">
                <button type="button" className="jr-ocr-capture" disabled={busy} onClick={() => void read('capture')}>
                  <ScanText aria-hidden="true" /> Capture region
                </button>
                <button type="button" disabled={busy} onClick={() => void read('clipboard')}><Clipboard aria-hidden="true" /> Use clipboard</button>
                <button type="button" disabled={busy} onClick={() => void read('file')}><Image aria-hidden="true" /> Choose image</button>
              </div>
              <label className="jr-ocr-result">
                <span>Extracted text</span>
                <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={250000} rows={7} />
              </label>
              <div className="jr-ocr-footer">
                <p className="jr-workspace-note" role="status">{status || 'English text is read on this device.'}</p>
                <button type="button" disabled={!text.trim() || busy} onClick={() => void copy()}><Copy aria-hidden="true" /> Copy text</button>
              </div>
            </>
          ) : <p className="jr-workspace-note">Open the Limepane desktop app to extract text.</p>}
        </div>
      </AppDialog>
    </>
  )
}
