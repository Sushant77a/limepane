import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/space-grotesk/400.css'
import '@fontsource/space-grotesk/600.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import { App } from './app/App'
import './styles/global.css'
import './styles/dialog.css'

const root = document.getElementById('root')
if (!root) throw new Error('Limepane needs a root element.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
