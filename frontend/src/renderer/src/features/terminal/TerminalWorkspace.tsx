import { Suspense, lazy, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronRight, Columns2, Pencil, Plus, SquareTerminal, X } from 'lucide-react'
import { maxTerminalSessions, type TerminalFolder, type TerminalGroup } from '../../../../shared/terminalWorkspace'
import { WindowControls } from '../command-center/WindowControls'
import { TerminalGroupEditor } from './TerminalGroupEditor'
import './terminal-workspace.css'

const TerminalSession = lazy(() => import('./TerminalSession'))

type Shell = { id: string; groupId: string; label: string; title?: string; folder?: TerminalFolder; ended?: boolean }
type View = { shells: Shell[]; panes: string[]; focused?: string }
type GroupEditor = { group: TerminalGroup | null }

function shortPath(path: string) {
  const parts = path.split('/').filter(Boolean)
  return parts.length > 2 ? `…/${parts.slice(-2).join('/')}` : path
}

function showShell(view: View, id: string, split = false): View {
  if (view.panes.includes(id)) return { ...view, focused: id }
  const current = view.focused ?? view.panes[0]
  const panes = split || !view.panes.length
    ? [...view.panes, id]
    : view.panes.map((pane) => pane === current ? id : pane)
  return { ...view, panes, focused: id }
}

function removeShell(view: View, id: string): View {
  const closed = view.shells.find((shell) => shell.id === id)
  const shells = view.shells.filter((shell) => shell.id !== id)
  if (!view.panes.includes(id)) return { ...view, shells }

  const available = shells.filter((shell) => !view.panes.includes(shell.id))
  const replacement = available.find((shell) => shell.groupId === closed?.groupId)
    ?? (view.panes.length === 1 ? available[0] : undefined)
  const panes = replacement
    ? view.panes.map((pane) => pane === id ? replacement.id : pane)
    : view.panes.filter((pane) => pane !== id)
  return { shells, panes, focused: view.focused === id ? replacement?.id ?? panes[0] : view.focused }
}

export function TerminalWorkspace() {
  const nextNumber = useRef(1)
  const pendingShortcut = useRef<'t' | 'w' | null>(null)
  const [view, setView] = useState<View>({ shells: [], panes: [] })
  const [groups, setGroups] = useState<TerminalGroup[]>([])
  const [collapsedGroups, setCollapsedGroups] = useState(() => new Set<string>())
  const [selectedGroupId, setSelectedGroupId] = useState<string>()
  const [editor, setEditor] = useState<GroupEditor | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)
  const [groupError, setGroupError] = useState(false)
  const api = window.jarvisTerminal
  const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? groups[0]
  const atCapacity = view.shells.length >= maxTerminalSessions
  const split = view.panes.length > 1

  useEffect(() => {
    if (!api) return
    let active = true
    void api.listGroups().then((stored) => {
      if (active) setGroups(stored)
    }).catch(() => {
      if (active) setGroupError(true)
    })
    return () => { active = false }
  }, [api])

  function setGroupExpanded(id: string, expanded: boolean) {
    setCollapsedGroups((previous) => {
      const wasExpanded = !previous.has(id)
      if (wasExpanded === expanded) return previous
      const next = new Set(previous)
      if (expanded) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function addShell(newPane = false) {
    if (!api || !selectedGroup || atCapacity || editor || (newPane && split)) return

    const id = crypto.randomUUID()
    const shell: Shell = { id, groupId: selectedGroup.id, label: `Shell ${nextNumber.current++}` }
    setGroupExpanded(selectedGroup.id, true)
    setView((previous) => showShell({ ...previous, shells: [...previous.shells, shell] }, id, newPane))
  }

  function selectShell(shell: Shell) {
    setSelectedGroupId(shell.groupId)
    setView((previous) => showShell(previous, shell.id))
    setFocusRequest((revision) => revision + 1)
  }

  function focusShell(shell: Shell) {
    setSelectedGroupId(shell.groupId)
    setView((previous) => previous.focused === shell.id ? previous : { ...previous, focused: shell.id })
  }

  function groupsChanged(updated: TerminalGroup[], id: string | undefined) {
    setGroups(updated)
    if (id) setSelectedGroupId(id)
    setEditor(null)
  }

  const updateShell = useCallback((id: string, changes: Pick<Shell, 'folder' | 'ended' | 'title'>) => {
    setView((previous) => ({
      ...previous,
      shells: previous.shells.map((shell) => shell.id === id ? { ...shell, ...changes } : shell),
    }))
  }, [])
  const showStartFolder = useCallback((id: string, startFolder: TerminalFolder) => {
    updateShell(id, { folder: startFolder })
  }, [updateShell])
  const markEnded = useCallback((id: string) => {
    updateShell(id, { ended: true })
  }, [updateShell])
  const showShellTitle = useCallback((id: string, title: string) => {
    updateShell(id, { title: title || undefined })
  }, [updateShell])

  function captureShortcut(event: KeyboardEvent<HTMLElement>) {
    const key = event.key.toLowerCase()
    if (editor || !event.ctrlKey || !event.shiftKey || (key !== 't' && key !== 'w')) return
    event.preventDefault()
    event.stopPropagation()
    if (!event.repeat) pendingShortcut.current = key
  }

  function runShortcut(event: KeyboardEvent<HTMLElement>) {
    const key = event.key.toLowerCase()
    if (key !== pendingShortcut.current) return
    pendingShortcut.current = null
    // Leave focus in the current terminal until xterm has processed the key release.
    const focused = view.focused
    if (key === 't') {
      addShell()
    } else if (key === 'w' && focused) {
      setView((previous) => removeShell(previous, focused))
    }
  }

  return (
    <main className="jr-app jr-terminal-app" data-tone="teal" aria-label="Terminal workspace" onKeyDownCapture={captureShortcut} onKeyUp={runShortcut}>
      <header className="jr-terminal-titlebar">
        <h1><SquareTerminal aria-hidden="true" /> Limepane Terminal</h1>
        <WindowControls name="terminal window" escapeExitsFullScreen={false} />
      </header>
      <div className="jr-terminal-workspace">
        <aside className="jr-terminal-sidebar" aria-label="Terminals">
          <div className="jr-terminal-sidebar-tools">
            <div className="jr-terminal-actions">
              <button type="button" className="jr-terminal-add" disabled={!selectedGroup || atCapacity} title="New terminal in the selected group (Ctrl+Shift+T)" onClick={() => addShell()}><Plus aria-hidden="true" /> New terminal</button>
              <button type="button" className="jr-terminal-split" aria-label="Split terminal" title="Open a second pane" disabled={!selectedGroup || view.panes.length !== 1 || atCapacity} onClick={() => addShell(true)}><Columns2 aria-hidden="true" /></button>
            </div>
            {atCapacity && <p className="jr-terminal-message" role="status">Close a terminal to open another.</p>}
          </div>
          <div className="jr-terminal-groups-heading">
            <h2>Groups</h2>
            <button type="button" aria-label="New group" title="New group" aria-haspopup="dialog" disabled={!api || groupError || !groups.length} onClick={() => setEditor({ group: null })}><Plus aria-hidden="true" /></button>
          </div>
          {groupError && <p className="jr-terminal-message" role="status">Couldn’t load terminal groups.</p>}
          <nav className="jr-terminal-list" aria-label="Terminal groups">
            {groups.map((group) => {
              const shells = view.shells.filter((shell) => shell.groupId === group.id)
              const expanded = shells.length > 0 && !collapsedGroups.has(group.id)
              const listId = `jr-terminal-shells-${group.id}`
              return (
                <div className="jr-terminal-group" key={group.id} role="group" aria-label={group.name}>
                  <div className="jr-terminal-group-row" data-selected={group.id === selectedGroup?.id}>
                    <button type="button" className="jr-terminal-group-toggle" aria-label={`${expanded ? 'Hide' : 'Show'} ${group.name} terminals`} aria-expanded={expanded} aria-controls={listId} title={expanded ? 'Hide terminals' : 'Show terminals'} disabled={!shells.length} onClick={() => setGroupExpanded(group.id, !expanded)}>
                      <ChevronRight aria-hidden="true" />
                    </button>
                    <button type="button" className="jr-terminal-group-select" aria-label={`Select ${group.name} group`} aria-description={group.folder.path} aria-pressed={group.id === selectedGroup?.id} title={group.folder.path} onClick={() => {
                      setSelectedGroupId(group.id)
                      setGroupExpanded(group.id, true)
                    }}>
                      <span><strong>{group.name}</strong><small>{shortPath(group.folder.path)}</small></span>
                    </button>
                    <button type="button" className="jr-terminal-edit-group" aria-label={`Edit ${group.name} group`} title="Edit group" aria-haspopup="dialog" onClick={() => setEditor({ group })}><Pencil aria-hidden="true" /></button>
                  </div>
                  <ul className="jr-terminal-group-shells" id={listId} hidden={!expanded}>
                    {shells.map((shell) => {
                      const label = shell.title ?? shell.label
                      const details = [shell.title, shell.folder?.path].filter(Boolean).join('\n')
                      return (
                        <li className="jr-terminal-item" key={shell.id} data-selected={view.panes.includes(shell.id)} data-focused={view.focused === shell.id}>
                          <button type="button" className="jr-terminal-select" aria-label={label} aria-pressed={view.panes.includes(shell.id)} title={details || undefined} onClick={() => selectShell(shell)}>
                            <SquareTerminal aria-hidden="true" />
                            <span>
                              <strong>{label}</strong>
                              {shell.ended ? <small>Exited</small> : shell.folder && shell.folder.path !== group.folder.path && <small>{shell.folder.name}</small>}
                            </span>
                          </button>
                          <button type="button" className="jr-terminal-close-shell" aria-label={`Close ${label}`} title="Close terminal" onClick={() => setView((previous) => removeShell(previous, shell.id))}><X aria-hidden="true" /></button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </nav>
        </aside>
        <div className="jr-terminal-panes" data-split={split}>
          <Suspense fallback={<p className="jr-terminal-message">Opening shell…</p>}>
            {view.shells.map((shell) => {
              const pane = view.panes.indexOf(shell.id)
              return (
                <section
                  className="jr-terminal-pane"
                  key={shell.id}
                  aria-label={`Terminal pane ${pane + 1}`}
                  hidden={pane < 0}
                  style={{ gridArea: pane === 1 ? 'secondary' : 'primary' }}
                  data-focused={shell.id === view.focused}
                  onFocus={() => focusShell(shell)}
                >
                  <div className="jr-terminal-screen">
                    <TerminalSession
                      id={shell.id}
                      groupId={shell.groupId}
                      title={shell.title ?? shell.label}
                      visible={pane >= 0}
                      focused={shell.id === view.focused}
                      focusRequest={focusRequest}
                      onFolder={showStartFolder}
                      onEnded={markEnded}
                      onTitle={showShellTitle}
                    />
                  </div>
                  <div className="jr-terminal-path" title={shell.folder?.path}>{shell.folder?.path}</div>
                </section>
              )
            })}
          </Suspense>
          {!view.panes.length && (
            <div className="jr-terminal-empty">
              <SquareTerminal aria-hidden="true" />
              <p>{api ? 'Open a terminal to start a shell.' : 'Open the Limepane desktop app to start a terminal.'}</p>
            </div>
          )}
        </div>
      </div>
      {editor && (
        <TerminalGroupEditor
          group={editor.group}
          canRemove={groups.length > 1 && !view.shells.some((shell) => shell.groupId === editor.group?.id)}
          onDone={groupsChanged}
          onClose={() => setEditor(null)}
        />
      )}
    </main>
  )
}
