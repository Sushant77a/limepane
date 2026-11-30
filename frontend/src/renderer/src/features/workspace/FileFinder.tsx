import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, File, Folder, FolderOpen, Pin, Search } from 'lucide-react'
import type { FileAction, FileSearch, FoundFile, Pin as SavedPin } from '../../../../shared/workspaceTools'
import { AppDialog } from '../../components/AppDialog'

type Props = { onPinsChange: (pins: SavedPin[]) => void }

export function FileFinder({ onPinsChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('Home')
  const [results, setResults] = useState<FileSearch | null>(null)
  const [status, setStatus] = useState('')
  const [acting, setActing] = useState(false)
  const workspace = window.jarvisWorkspace

  useEffect(() => {
    if (!open || !workspace || query.trim().length < 2) return
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const found = await workspace.findFiles(query)
        if (!cancelled) {
          setResults(found)
          setStatus(found.limited ? 'Showing the first 60 matches. Narrow your search for more specific results.' : '')
        }
      } catch {
        if (!cancelled) setStatus('Couldn’t search this folder. Choose another folder and try again.')
      }
    }, 220)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      void workspace.cancelSearch().catch(() => undefined)
    }
  }, [open, query, scope, workspace])

  async function chooseFolder() {
    if (!workspace) return
    setActing(true)
    try {
      const folder = await workspace.chooseSearchFolder()
      if (folder && folder !== scope) {
        setResults(null)
        setStatus(query.trim().length >= 2 ? 'Searching…' : '')
        setScope(folder)
      }
      input.current?.focus()
    } catch {
      setStatus('Couldn’t select that folder.')
    } finally {
      setActing(false)
    }
  }

  async function act(action: FileAction, result: FoundFile) {
    if (!workspace) return
    setActing(true)
    setStatus('')
    try {
      const pins = await workspace.fileAction(action, result.path)
      if (pins) {
        onPinsChange(pins)
        setStatus(`Pinned ${result.name}.`)
      }
    } catch {
      setStatus(action === 'pin' ? 'Couldn’t pin this result. Check your pinned actions.' : 'Couldn’t open this result. Search again to refresh it.')
    } finally {
      setActing(false)
    }
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => {
        setResults(null)
        setStatus(query.trim().length >= 2 ? 'Searching…' : '')
        setOpen(true)
        dialog.current?.showModal()
        input.current?.focus()
      }}>
        <Search aria-hidden="true" /> Find files
      </button>
      <AppDialog dialog={dialog} title="Find files" tone="teal" onClose={() => setOpen(false)}>
        <div className="jr-workspace-content">
          {workspace ? (
            <>
              <div className="jr-find-scope">
                <p title={scope}><Folder aria-hidden="true" /> <span>{scope}</span></p>
                <button type="button" onClick={() => void chooseFolder()} disabled={acting}>Choose folder</button>
              </div>
              <form className="jr-find-form" onSubmit={(event) => {
                event.preventDefault()
                const first = results?.matches[0]
                if (first && !acting) void act('open', first)
              }}>
                <Search aria-hidden="true" />
                <input ref={input} type="search" aria-label="Search file names" placeholder="Search file names…" maxLength={120} value={query} onChange={(event) => {
                  const value = event.target.value
                  setQuery(value)
                  setResults(null)
                  setStatus(value.trim().length >= 2 ? 'Searching…' : '')
                }} />
              </form>
              {status && <p className="jr-workspace-note" role="status">{status}</p>}
              {results?.matches.length === 0 && <p className="jr-workspace-note" role="status">No files or folders match.</p>}
              {!!results?.matches.length && <ul className="jr-workspace-list" aria-label="Search results">
                {results.matches.map((item) => {
                  const Icon = item.kind === 'folder' ? Folder : File
                  return (
                    <li key={item.path}>
                      <button type="button" className="jr-result-open" aria-label={`Open ${item.name}`} disabled={acting} onClick={() => void act('open', item)}>
                        <Icon aria-hidden="true" />
                        <span><strong>{item.name}</strong><small title={item.location}>{item.location === '.' ? 'In search folder' : item.location}</small></span>
                        <ArrowUpRight aria-hidden="true" />
                      </button>
                      <button type="button" className="jr-workspace-icon" aria-label={`Show ${item.name} in its folder`} title="Show in folder" disabled={acting} onClick={() => void act('reveal', item)}>
                        <FolderOpen aria-hidden="true" />
                      </button>
                      <button type="button" className="jr-workspace-icon" aria-label={`Pin ${item.name}`} title="Pin this result" disabled={acting} onClick={() => void act('pin', item)}>
                        <Pin aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>}
            </>
          ) : <p className="jr-workspace-note">Open the Limepane desktop app to search your files.</p>}
        </div>
      </AppDialog>
    </>
  )
}
