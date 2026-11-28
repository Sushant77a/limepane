import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FolderOpen, Trash2 } from 'lucide-react'
import type { TerminalGroup } from '../../../../shared/terminalWorkspace'
import { AppDialog } from '../../components/AppDialog'

type Props = {
  group: TerminalGroup | null
  canRemove: boolean
  onDone: (groups: TerminalGroup[], selectedId: string | undefined) => void
  onClose: () => void
}

export function TerminalGroupEditor({ group, canRemove, onDone, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(group?.name ?? '')
  const [folder, setFolder] = useState(group?.folder)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const api = window.jarvisTerminal

  useEffect(() => {
    const current = dialog.current
    if (current && !current.open) {
      current.showModal()
      nameInput.current?.focus()
    }
  }, [])

  async function browse() {
    if (!api || busy) return
    setBusy(true)
    setError('')
    try {
      const chosen = await api.chooseFolder(folder?.path)
      if (!chosen) return
      setFolder(chosen)
      if (!name.trim()) setName(chosen.name)
    } catch {
      setError('Couldn’t select that folder.')
    } finally {
      setBusy(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!api || busy || !name.trim() || !folder) return
    setBusy(true)
    setError('')
    try {
      const groups = await api.saveGroup({ id: group?.id, name: name.trim(), path: folder.path })
      onDone(groups, group?.id ?? groups.at(-1)?.id)
    } catch {
      setError('Couldn’t save the group. Check that the folder is still available.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!api || busy || !group || !canRemove) return
    setBusy(true)
    setError('')
    try {
      onDone(await api.removeGroup(group.id), undefined)
    } catch {
      setError('Couldn’t remove this group. Check that it has no open terminals.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppDialog dialog={dialog} title={group ? 'Edit terminal group' : 'New terminal group'} tone="teal" onClose={onClose}>
      <form className="jr-terminal-group-form" onSubmit={save}>
        <label>
          Group name
          <input ref={nameInput} type="text" value={name} maxLength={80} autoComplete="off" onChange={(event) => setName(event.target.value)} />
        </label>
        <div className="jr-terminal-group-folder">
          <div>
            <span>Start folder</span>
            <strong title={folder?.path}>{folder?.path ?? 'Choose a folder'}</strong>
          </div>
          <button type="button" disabled={busy} onClick={() => void browse()}><FolderOpen aria-hidden="true" /> Browse</button>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="jr-terminal-group-form-actions">
          {group && canRemove && <button type="button" disabled={busy} onClick={() => void remove()}><Trash2 aria-hidden="true" /> Remove group</button>}
          <button type="submit" className="jr-terminal-add" disabled={busy || !folder || !name.trim()}>
            {group ? 'Save group' : 'Create group'}
          </button>
        </div>
      </form>
    </AppDialog>
  )
}
