import { useRef, useState } from 'react'
import { Battery, Cpu, HardDrive, MemoryStick, Monitor } from 'lucide-react'
import type { Usage } from '../../../../shared/desktopControls'
import { AppDialog } from '../../components/AppDialog'
import { useDesktopStatus } from './useDesktopStatus'

const gibibytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GiB`

function describeUsage(usage: Usage | null) {
  return usage ? `${gibibytes(usage.used)} / ${gibibytes(usage.total)}` : 'Unavailable'
}

function percentUsed(usage: Usage | null) {
  return usage && usage.total > 0 ? Math.round(usage.used / usage.total * 100) : null
}

export function PcStatusPanel() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const { status, error } = useDesktopStatus(open, window.jarvisDesktop?.pcStatus)
  const metrics = status ? [
    { label: 'CPU', Icon: Cpu, value: status.cpuPercent, text: status.cpuPercent === null ? 'Sampling…' : `${status.cpuPercent}%` },
    { label: 'Memory', Icon: MemoryStick, value: percentUsed(status.memory), text: describeUsage(status.memory) },
    { label: 'Home disk', Icon: HardDrive, value: percentUsed(status.disk), text: describeUsage(status.disk) },
    { label: 'Battery', Icon: Battery, value: status.battery?.percent ?? null, text: status.battery ? `${status.battery.percent}% · ${status.battery.status}` : 'Unavailable' },
  ] : []

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal()
          setOpen(true)
        }}
      >
        <Monitor aria-hidden="true" /> PC status
      </button>
      <AppDialog dialog={dialog} title="PC status" tone="mint" onClose={() => setOpen(false)}>
        {error && <p className="jr-dialog-note" role="status">{error}</p>}
        {!status && !error && <p className="jr-dialog-note" role="status">Reading system status…</p>}
        {status && (
          <dl className="jr-pc-metrics">
            {metrics.map(({ label, Icon, value, text }) => (
              <div key={label}>
                <dt><Icon aria-hidden="true" /> {label}</dt>
                <dd>
                  <strong>{text}</strong>
                  {value !== null && <meter aria-label={`${label} percentage`} min={0} max={100} value={value} />}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </AppDialog>
    </>
  )
}
