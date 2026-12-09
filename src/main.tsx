import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'

import { App } from './App'
import { keepDisplaySettingsApplied } from './game/displaySettings'
import { installer } from './pwa/install'
import { updater } from './pwa/update'

// Install as an app: keep the browser's offer for the INSTALL button, and on the
// built site start the service worker that makes the site open offline.
installer.listen(window)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void updater.start(navigator.serviceWorker, () => window.location.reload(), document)
  })
}

keepDisplaySettingsApplied(document.documentElement)

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Root element #root not found')

createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
