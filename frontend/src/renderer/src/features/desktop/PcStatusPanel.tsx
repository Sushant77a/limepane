import { useRef } from 'react'
import { Battery, Cpu, HardDrive, MemoryStick, Monitor } from 'lucide-react'
import { usagePercent, type PcStatus, type Usage } from '../../../../shared/desktopControls'
import { AppDialog } from '../../components/AppDialog'

const gibibytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GiB`

function describeUsage(usage: Usage | null) {
  return usage ? `${gibibytes(usage.used)} / ${gibibytes(usage.total)}` : 'Unavailable'
}

export function PcStatusPanel({ status, error }: { status: PcStatus | null; error: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const metrics = status ? [
    { label: 'CPU', Icon: Cpu, value: status.cpuPercent, text: status.cpuPercent === null ? 'Sampling…' : `${status.cpuPercent}%` },
    { label: 'Memory', Icon: MemoryStick, value: usagePercent(status.memory), text: describeUsage(status.memory) },
    { label: 'Home disk', Icon: HardDrive, value: usagePercent(status.disk), text: describeUsage(status.disk) },
    { label: 'Battery', Icon: Battery, value: status.battery?.percent ?? null, text: status.battery ? `${status.battery.percent}% · ${status.battery.status}` : 'Unavailable' },
  ] : []

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Monitor aria-hidden="true" /> PC status
      </button>
      <AppDialog dialog={dialog} title="PC status" tone="mint">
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
