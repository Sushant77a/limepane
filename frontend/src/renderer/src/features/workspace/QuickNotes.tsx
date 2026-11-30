import { useRef, useState, type FormEvent, type Ref } from 'react'
import { NotebookPen, Search, Trash2 } from 'lucide-react'
import { AppDialog } from '../../components/AppDialog'
import { isDateKey, localDateKey } from './localDate'
import './quick-notes.css'

type Note = { id: string; text: string; date: string }

// Keep the original key so entries from the Memory preview carry over.
const storageKey = 'jarvis.preview-memory'
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

function readNotes(): Note[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(stored)) return []

    return stored.flatMap((item) => {
      if (typeof item?.id !== 'string' || typeof item.text !== 'string' || !item.text.trim()) return []
      return [{ id: item.id, text: item.text, date: isDateKey(item.date) ? item.date : '' }]
    })
  } catch {
    return []
  }
}

export function QuickNotes({ launcher }: { launcher: Ref<HTMLButtonElement> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const [notes, setNotes] = useState(readNotes)
  const [text, setText] = useState('')
  const [today, setToday] = useState(() => localDateKey(new Date()))
  const [chosenDate, setChosenDate] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [saveError, setSaveError] = useState(false)
  const noteDate = chosenDate ?? today
  const search = query.trim().toLocaleLowerCase()
  const visibleNotes = notes
    .map((note) => ({ ...note, dateLabel: note.date ? dateFormat.format(new Date(`${note.date}T12:00:00`)) : 'Undated' }))
    .filter((note) => [note.text, note.date, note.dateLabel].some((value) => value.toLocaleLowerCase().includes(search)))
    .sort((left, right) => right.date.localeCompare(left.date))

  function openNotes() {
    if (!text.trim() && editingId === null) setToday(localDateKey(new Date()))
    dialog.current?.showModal()
    editor.current?.focus()
  }

  function save(next: Note[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      setSaveError(true)
      return false
    }
    setNotes(next)
    setSaveError(false)
    return true
  }

  function resetEditor() {
    setText('')
    setToday(localDateKey(new Date()))
    setChosenDate(null)
    setEditingId(null)
    editor.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = text.trim()
    if (!value || (noteDate && !isDateKey(noteDate))) return

    const next = editingId === null
      ? [{ id: crypto.randomUUID(), text: value, date: noteDate }, ...notes]
      : notes.map((note) => note.id === editingId ? { ...note, text: value, date: noteDate } : note)

    if (save(next)) {
      if (editingId === null) setQuery('')
      resetEditor()
    }
  }

  function edit(note: Note) {
    setEditingId(note.id)
    setText(note.text)
    setChosenDate(note.date)
    editor.current?.focus()
  }

  function remove(id: string) {
    if (save(notes.filter((note) => note.id !== id))) {
      if (id === editingId) resetEditor()
      else editor.current?.focus()
    }
  }

  return (
    <>
      <button ref={launcher} type="button" aria-haspopup="dialog" onClick={openNotes}>
        <NotebookPen aria-hidden="true" /> Quick Notes
      </button>
      <AppDialog dialog={dialog} title="Quick Notes" tone="copper" className="jr-notes-dialog">
        <div className="jr-notes-layout">
          <form className="jr-notes-editor" onSubmit={submit} onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!event.repeat) event.currentTarget.requestSubmit()
            }
          }}>
            <h3>{editingId === null ? 'New note' : 'Edit note'}</h3>
            <textarea
              ref={editor}
              aria-label="Note text"
              placeholder="Jot something down…"
              rows={8}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <div className="jr-notes-actions">
              <label>
                <span>Date</span>
                <input
                  type="date"
                  min="0001-01-01"
                  max="9999-12-31"
                  value={noteDate}
                  required={editingId === null}
                  onChange={(event) => setChosenDate(event.target.value)}
                />
              </label>
              <div>
                {editingId !== null && <button type="button" onClick={resetEditor}>Cancel</button>}
                <button type="submit" disabled={!text.trim() || (editingId === null && !noteDate)} aria-keyshortcuts="Control+Enter Meta+Enter">
                  {editingId === null ? 'Save note' : 'Save changes'}
                </button>
              </div>
            </div>
            {saveError && <p className="jr-workspace-note" role="alert">Couldn’t save your changes. Try again.</p>}
          </form>

          <section className="jr-notes-archive" aria-labelledby="jr-notes-saved-title">
            <h3 id="jr-notes-saved-title">Saved notes</h3>
            <label className="jr-notes-search">
              <Search aria-hidden="true" />
              <input type="search" aria-label="Search notes" placeholder="Search text or date…" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className="jr-notes-results">
              {visibleNotes.length ? (
                <ul className="jr-notes-list" aria-label="Saved notes">
                  {visibleNotes.map((note) => {
                    const lineBreak = note.text.indexOf('\n')
                    const title = lineBreak === -1 ? note.text : note.text.slice(0, lineBreak)
                    const preview = lineBreak === -1 ? '' : note.text.slice(lineBreak + 1).trimStart()
                    return (
                      <li key={note.id} data-editing={editingId === note.id}>
                        <button type="button" className="jr-note-open" aria-label={`Edit ${title}`} onClick={() => edit(note)}>
                          {note.date ? <time dateTime={note.date}>{note.dateLabel}</time> : <small>{note.dateLabel}</small>}
                          <strong>{title}</strong>
                          {preview && <span>{preview}</span>}
                        </button>
                        <button type="button" className="jr-workspace-icon" aria-label={`Delete ${title}`} title="Delete note" onClick={() => remove(note.id)}>
                          <Trash2 aria-hidden="true" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="jr-workspace-note" role="status">{search ? 'No notes match your search.' : 'No notes yet.'}</p>
              )}
            </div>
          </section>
        </div>
      </AppDialog>
    </>
  )
}
