import type { DesktopControls } from '../../shared/desktopControls'
import type { TerminalWorkspaceApi } from '../../shared/terminalWorkspace'
import type { WindowControl } from '../../shared/windowControls'
import type { WorkspaceTools } from '../../shared/workspaceTools'

declare global {
  interface Window {
    jarvisDesktop?: DesktopControls
    jarvisTerminal?: TerminalWorkspaceApi
    jarvisWorkspace?: WorkspaceTools
    jarvisWindow?: {
      control: (action: WindowControl) => void
    }
  }
}

export {}
