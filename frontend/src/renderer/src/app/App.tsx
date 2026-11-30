import { useEffect, useRef, useState } from 'react'
import { CommandCenter } from '../features/command-center/CommandCenter'
import { DsaWorkspace } from '../features/dsa/DsaWorkspace'
import { TerminalWorkspace } from '../features/terminal/TerminalWorkspace'

export function App() {
  const [dsaOpen, setDsaOpen] = useState(false)
  const dsaLauncher = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!dsaOpen && dsaLauncher.current) {
      dsaLauncher.current.focus()
      dsaLauncher.current = null
    }
  }, [dsaOpen])

  if (window.location.hash === '#terminal') return <TerminalWorkspace />

  return (
    <>
      <CommandCenter hidden={dsaOpen} onOpenDsa={(launcher) => {
        dsaLauncher.current = launcher
        setDsaOpen(true)
      }} />
      {dsaOpen && <DsaWorkspace onBack={() => setDsaOpen(false)} />}
    </>
  )
}
