import { useRef, useState, type FormEvent } from 'react'
import { Brain, Pencil, Trash2 } from 'lucide-react'
import { AppDialog } from '../../components/AppDialog'
import './preview.css'

type MemoryNote = { id: string; text: string }

const memoryKey = 'jarvis.preview-memory'

function readMemory(): MemoryNote[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(memoryKey) ?? '[]')
    if (Array.isArray(value)) {
      return value.filter((item): item is MemoryNote =>
        typeof item?.id === 'string' && typeof item.text === 'string',
      )
    }
  } catch {
    // Start with an empty list when local storage is unavailable.
  }
  return []
}

export function Memory() {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const [notes, setNotes] = useState(readMemory)
  const [text, setText] = useState('')
  const [editId, setEditId] = useState<string | null>(null)

  function saveNotes(next: MemoryNote[]) {
    setNotes(next)
    try {
      localStorage.setItem(memoryKey, JSON.stringify(next))
    } catch {
      // Edits remain available in the current session.
    }
  }

  function clearEditor() {
    setEditId(null)
    setText('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = text.trim()
    if (!value) return
    const next = editId
      ? notes.map((note) => note.id === editId ? { ...note, text: value } : note)
      : [{ id: crypto.randomUUID(), text: value }, ...notes]
    saveNotes(next)
    clearEditor()
  }

  function edit(note: MemoryNote) {
    setEditId(note.id)
    setText(note.text)
    input.current?.focus()
  }

  function remove(id: string) {
    saveNotes(notes.filter((note) => note.id !== id))
    if (editId === id) clearEditor()
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Brain aria-hidden="true" /> Memory
      </button>
      <AppDialog dialog={dialog} title="Memory" tone="copper">
        <form className="jr-preview-form" onSubmit={submit}>
          <label className="jr-preview-field">
            {editId ? 'Edit memory' : 'Remember this'}
            <textarea
              ref={input}
              rows={2}
              maxLength={280}
              required
              placeholder="Add a note or preference…"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <div className="jr-preview-actions">
            {editId && <button type="button" onClick={clearEditor}>Cancel edit</button>}
            <button type="submit" className="jr-preview-submit" disabled={!text.trim()}>
              {editId ? 'Save changes' : 'Save memory'}
            </button>
          </div>
        </form>
        {notes.length ? (
          <ul className="jr-memory-list" aria-label="Saved memories">
            {notes.map((note) => (
              <li key={note.id}>
                <p>{note.text}</p>
                <div className="jr-memory-actions">
                  <button type="button" aria-label={`Edit memory: ${note.text}`} title="Edit memory" onClick={() => edit(note)}>
                    <Pencil aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={`Delete memory: ${note.text}`} title="Delete memory" onClick={() => remove(note.id)}>
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="jr-dialog-note">Add a note to try this memory preview.</p>
        )}
        <p className="jr-dialog-note">Preview memories are saved on this device.</p>
      </AppDialog>
    </>
  )
}
