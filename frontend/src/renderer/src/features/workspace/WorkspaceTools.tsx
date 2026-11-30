import { useEffect, useState, type Ref } from 'react'
import { Boxes, LayoutGrid, SquareTerminal } from 'lucide-react'
import type { Pin } from '../../../../shared/workspaceTools'
import { ActivityGroup } from '../command-center/ActivityGroup'
import { FileFinder } from './FileFinder'
import { PinnedActions } from './PinnedActions'
import { QuickNotes } from './QuickNotes'
import { ScreenshotText } from './ScreenshotText'
import { TodoList } from './TodoList'
import type { useTodoTasks } from './useTodoTasks'
import './workspace.css'

export function WorkspaceTools({ onOpenFocusTimer, onOpenDsa, todo, notesLauncher, terminalLauncher }: {
  onOpenFocusTimer: () => void
  onOpenDsa: (launcher: HTMLButtonElement) => void
  todo: ReturnType<typeof useTodoTasks>
  notesLauncher: Ref<HTMLButtonElement>
  terminalLauncher: Ref<HTMLButtonElement>
}) {
  const [pins, setPins] = useState<Pin[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [terminalFailed, setTerminalFailed] = useState(false)
  const workspace = window.jarvisWorkspace

  useEffect(() => {
    if (!workspace) return
    let cancelled = false
    void workspace.listPins().then((stored) => {
      if (!cancelled) setPins(stored)
    }).catch(() => {
      if (!cancelled) setLoadFailed(true)
    })
    return () => { cancelled = true }
  }, [workspace])

  function updatePins(next: Pin[]) {
    setPins(next)
    setLoadFailed(false)
  }

  async function openTerminal() {
    const terminal = window.jarvisTerminal
    if (!terminal) {
      setTerminalFailed(true)
      return
    }
    try {
      await terminal.openWindow()
      setTerminalFailed(false)
    } catch {
      setTerminalFailed(true)
    }
  }

  return (
    <>
      <ActivityGroup title="Workspace" icon={LayoutGrid} tone="violet">
        <div className="jr-desktop-tools jr-workspace-tools" role="group" aria-label="Workspace tools">
          <FileFinder onPinsChange={updatePins} />
          <ScreenshotText />
          <TodoList {...todo} />
          <QuickNotes launcher={notesLauncher} />
          <button type="button" onClick={(event) => onOpenDsa(event.currentTarget)}>
            <Boxes aria-hidden="true" /> DSA Understander
          </button>
          <button ref={terminalLauncher} type="button" onClick={() => void openTerminal()}>
            <SquareTerminal aria-hidden="true" /> Terminal workspace
          </button>
          {terminalFailed && <p className="jr-workspace-note" role="status">Couldn’t open the terminal window.</p>}
        </div>
      </ActivityGroup>
      <PinnedActions pins={pins} onChange={updatePins} onOpenFocusTimer={onOpenFocusTimer} />
      {loadFailed && <p className="jr-workspace-note" role="status">Couldn’t load saved pins.</p>}
    </>
  )
}
