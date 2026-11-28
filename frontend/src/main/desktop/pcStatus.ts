import { readFile, readdir, statfs } from 'node:fs/promises'
import { cpus, freemem, homedir, totalmem } from 'node:os'
import { join } from 'node:path'
import type { PcStatus, Usage } from '../../shared/desktopControls'

function cpuTotals() {
  return cpus().reduce((sum, { times }) => ({
    idle: sum.idle + times.idle,
    total: sum.total + times.user + times.nice + times.sys + times.irq + times.idle,
  }), { idle: 0, total: 0 })
}

let previousCpu = cpuTotals()

function readCpuPercent(): number | null {
  const current = cpuTotals()
  const elapsed = current.total - previousCpu.total
  const idle = current.idle - previousCpu.idle
  previousCpu = current
  return elapsed > 0 ? Math.round(100 * Math.max(0, Math.min(1, 1 - idle / elapsed))) : null
}

async function readMemory(): Promise<Usage> {
  const total = totalmem()
  const info = await readFile('/proc/meminfo', 'utf8').catch(() => '')
  const available = /^MemAvailable:\s+(\d+)\s+kB/m.exec(info)
  const free = available ? Number(available[1]) * 1024 : freemem()
  return { used: Math.max(0, total - free), total }
}

async function readDisk(): Promise<Usage | null> {
  try {
    const { blocks, bfree, bsize } = await statfs(homedir())
    return { used: (blocks - bfree) * bsize, total: blocks * bsize }
  } catch {
    return null
  }
}

async function readBattery(): Promise<PcStatus['battery']> {
  const directory = '/sys/class/power_supply'
  const devices = await readdir(directory).catch(() => [])
  for (const device of devices) {
    const path = join(directory, device)
    try {
      const type = await readFile(join(path, 'type'), 'utf8')
      if (type.trim() !== 'Battery') continue

      const [capacity, state] = await Promise.all([
        readFile(join(path, 'capacity'), 'utf8'),
        readFile(join(path, 'status'), 'utf8'),
      ])
      const percent = Number.parseInt(capacity, 10)
      if (Number.isInteger(percent) && percent >= 0 && percent <= 100) {
        return { percent, status: state.trim() }
      }
    } catch {
      // Power devices can disappear when the system changes power source.
    }
  }
  return null
}

export async function readPcStatus(): Promise<PcStatus> {
  const cpuPercent = readCpuPercent()
  const [memory, disk, battery] = await Promise.all([readMemory(), readDisk(), readBattery()])
  return { cpuPercent, memory, disk, battery }
}
