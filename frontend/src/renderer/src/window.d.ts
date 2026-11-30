import type { DesktopControls } from '../../shared/desktopControls'
import type { FocusTimerApi } from '../../shared/focusTimer'
import type { OpenCodeApi } from '../../shared/openCode'
import type { SportsApi } from '../../shared/sports'
import type { TerminalWorkspaceApi } from '../../shared/terminalWorkspace'
import type { WindowControl } from '../../shared/windowControls'
import type { WorkspaceTools } from '../../shared/workspaceTools'

declare global {
  interface Window {
    jarvisDesktop?: DesktopControls
    jarvisFocusTimer?: FocusTimerApi
    jarvisOpenCode?: OpenCodeApi
    jarvisSports?: SportsApi
    jarvisTerminal?: TerminalWorkspaceApi
    jarvisWorkspace?: WorkspaceTools
    jarvisWindow?: {
      control: (action: WindowControl) => void
    }
  }
}

export {}
