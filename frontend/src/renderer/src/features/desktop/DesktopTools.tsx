import { MediaControlsPanel } from './MediaControlsPanel'
import { PcStatusPanel } from './PcStatusPanel'
import './desktop.css'

export function DesktopTools() {
  return (
    <div className="jr-desktop-tools" role="group" aria-label="Desktop tools">
      <PcStatusPanel />
      <MediaControlsPanel />
    </div>
  )
}
