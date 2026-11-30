import type { PcStatus } from '../../../../shared/desktopControls'
import { MediaControlsPanel } from './MediaControlsPanel'
import { PcStatusPanel } from './PcStatusPanel'
import type { useMediaControls } from './useMediaControls'
import './desktop.css'

export function DesktopTools({ pc, media }: {
  pc: { status: PcStatus | null; error: string }
  media: ReturnType<typeof useMediaControls>
}) {
  return (
    <div className="jr-desktop-tools" role="group" aria-label="Desktop tools">
      <PcStatusPanel {...pc} />
      <MediaControlsPanel {...media} />
    </div>
  )
}
