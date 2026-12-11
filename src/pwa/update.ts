import { useSyncExternalStore } from 'react'

// Registers the service worker (/sw.js, see swSource.ts) and tells the page
// when a new version of the site has been downloaded and is waiting.

/** What this file needs from a service worker: the browser's own, or a fake in tests. */
export type WorkerLike = {
  state: string
  postMessage: (message: { type: 'SKIP_WAITING' }) => void
  addEventListener: (type: 'statechange', listener: () => void) => void
}

export type RegistrationLike = {
  waiting: WorkerLike | null
  installing: WorkerLike | null
  update: () => Promise<unknown>
  addEventListener: (type: 'updatefound', listener: () => void) => void
}

export type ContainerLike = {
  controller: unknown
  register: (url: string) => Promise<RegistrationLike>
  addEventListener: (type: 'controllerchange', listener: () => void) => void
}

type VisibilityLike = {
  visibilityState: string
  addEventListener: (type: 'visibilitychange', listener: () => void) => void
}

export type Updater = {
  /** Register the worker and start watching for new versions. Never throws. */
  start: (container: ContainerLike, reload: () => void, doc?: VisibilityLike) => Promise<void>
  subscribe: (listener: () => void) => () => void
  /** Has a new version been downloaded, waiting to take over? */
  ready: () => boolean
  /** Switch to the new version: it takes over, then the page reloads. */
  apply: () => void
}

export function createUpdater(): Updater {
  let waiting: WorkerLike | null = null
  let applying = false
  // Another tab switched to the new version: this page is the old one and only needs loading again.
  let stale = false
  let reloadPage: () => void = () => {}
  const listeners = new Set<() => void>()

  const tell = () => {
    for (const listener of [...listeners]) listener()
  }

  const setWaiting = (worker: WorkerLike) => {
    waiting = worker
    tell()
  }

  return {
    async start(container, reload, doc) {
      reloadPage = reload
      // A page with no worker in charge is on its first visit: the first worker
      // also "takes over", and then there is nothing to reload.
      const firstVisit = !container.controller
      container.addEventListener('controllerchange', () => {
        // The new worker took over because this page asked it to: load the new page.
        if (applying) reloadPage()
        // Another tab asked: this page is now the old version, waiting to be loaded again.
        else if (!firstVisit && !stale) {
          stale = true
          tell()
        }
      })
      try {
        const registration = await container.register('/sw.js')
        // A page without a controller is on its first visit: the worker
        // being installed is not an update, it is the first copy.
        if (registration.waiting && container.controller) setWaiting(registration.waiting)
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing
          if (!worker) return
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && container.controller) setWaiting(worker)
          })
        })
        // Coming back to a tab left open: ask if there is a new version.
        doc?.addEventListener('visibilitychange', () => {
          if (doc.visibilityState === 'visible') registration.update().catch(() => {})
        })
      } catch {
        // No service worker (private mode, an old browser, a blocked script):
        // the site works as before, just not offline.
      }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    ready: () => waiting !== null || stale,
    apply() {
      if (stale) {
        reloadPage()
        return
      }
      if (!waiting) return
      // Another tab may have switched already: then the new version only needs loading.
      if (waiting.state !== 'installed') {
        reloadPage()
        return
      }
      applying = true
      waiting.postMessage({ type: 'SKIP_WAITING' })
    },
  }
}

/** The one updater of the running site. */
export const updater = createUpdater()

/** True once a new version is waiting. */
export function useUpdateReady(source: Updater = updater): boolean {
  return useSyncExternalStore(source.subscribe, source.ready)
}
