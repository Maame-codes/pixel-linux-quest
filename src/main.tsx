import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'

import { App } from './App'
import { keepDisplaySettingsApplied } from './game/displaySettings'
import { isEmbedded } from './game/embed'
import { installer } from './pwa/install'
import { autoUpdate } from './pwa/autoUpdate'
import { updater } from './pwa/update'

// Install as an app: keep the browser's offer for the INSTALL button, and on the
// built site start the service worker that makes the site open offline.
// The embed page (/embed) sits in someone else's page, so it starts no
// service worker and keeps no offline copy there.
installer.listen(window)
if (import.meta.env.PROD && 'serviceWorker' in navigator && !isEmbedded()) {
  window.addEventListener('load', () => {
    void updater.start(navigator.serviceWorker, () => window.location.reload(), document)
    autoUpdate.start()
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
