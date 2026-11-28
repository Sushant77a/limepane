import { useRef, useState, type FormEvent } from 'react'
import { FileText } from 'lucide-react'
import { AppDialog } from '../../components/AppDialog'
import './preview.css'

export function FileQuestion({ onAsk }: { onAsk: (filename: string, question: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [filename, setFilename] = useState('')
  const [question, setQuestion] = useState('')
  const [fileError, setFileError] = useState('')

  function chooseFile(file?: File) {
    const valid = file && /\.(pdf|txt|md)$/i.test(file.name)
    setFilename(valid ? file.name : '')
    setFileError(file && !valid ? 'Choose a PDF, TXT, or Markdown file.' : '')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = question.trim()
    if (!filename || !text) return
    onAsk(filename, text)
    dialog.current?.close()
    setFilename('')
    setQuestion('')
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <FileText aria-hidden="true" /> Ask about a file
      </button>
      <AppDialog dialog={dialog} title="Ask about a file" tone="teal">
        <form className="jr-preview-form" onSubmit={submit}>
          <label
            className="jr-preview-field jr-file-drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              if (fileInput.current) fileInput.current.value = ''
              chooseFile(event.dataTransfer.files[0])
            }}
          >
            PDF or text note
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            <small>{filename || 'Drop a file here or choose one.'}</small>
          </label>
          {fileError && <p role="alert">{fileError}</p>}
          <label className="jr-preview-field">
            Question
            <input
              placeholder="What would you like to ask?"
              maxLength={320}
              required
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </label>
          <button type="submit" className="jr-preview-submit" disabled={!filename || !question.trim()}>
            Preview question
          </button>
        </form>
        <p className="jr-dialog-note">The preview uses the file name and question.</p>
      </AppDialog>
    </>
  )
}
