import { lazy, Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import { WindowControls } from '../command-center/WindowControls'
import './dsa.css'

const DsaStudio = lazy(() => import('./DsaStudio'))

export function DsaWorkspace({ onBack }: { onBack: () => void }) {
  return (
    <main className="jr-app dsa-workspace" aria-labelledby="dsa-title">
      <header className="dsa-header">
        <button type="button" className="dsa-back" onClick={onBack} autoFocus>
          <ArrowLeft aria-hidden="true" /> Back to Limepane
        </button>
        <h1 id="dsa-title">DSA Understander</h1>
        <WindowControls />
      </header>
      <Suspense fallback={<p className="dsa-loading" role="status">Opening the workspace…</p>}>
        <DsaStudio />
      </Suspense>
    </main>
  )
}
