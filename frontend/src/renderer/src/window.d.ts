import type { DesktopControls } from '../../shared/desktopControls'
import type { OpenCodeApi } from '../../shared/openCode'
import type { TerminalWorkspaceApi } from '../../shared/terminalWorkspace'
import type { WindowControl } from '../../shared/windowControls'
import type { WorkspaceTools } from '../../shared/workspaceTools'

declare global {
  interface Window {
    jarvisDesktop?: DesktopControls
    jarvisOpenCode?: OpenCodeApi
    jarvisTerminal?: TerminalWorkspaceApi
    jarvisWorkspace?: WorkspaceTools
    jarvisWindow?: {
      control: (action: WindowControl) => void
    }
  }
}

export {}
