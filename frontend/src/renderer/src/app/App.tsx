import { CommandCenter } from '../features/command-center/CommandCenter'
import { TerminalWorkspace } from '../features/terminal/TerminalWorkspace'

export function App() {
  return window.location.hash === '#terminal' ? <TerminalWorkspace /> : <CommandCenter />
}
