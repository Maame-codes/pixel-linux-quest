import { useSyncExternalStore } from 'react'

// Installing the site as an app. Browsers that can install it (Chrome, Edge
// and others built on Chromium) fire "beforeinstallprompt"; the event is kept
// so the INSTALL button can open the browser's own install dialog later.
// Safari on iPhone and iPad has no such event: there the player uses
// Share, then Add to Home Screen.

/** The browser's "beforeinstallprompt" event (not in TypeScript's DOM types). */
export type InstallPromptEvent = {
  preventDefault: () => void
  prompt: () => Promise<unknown>
}

type WindowLike = {
  addEventListener: (type: string, listener: (event: Event) => void) => void
}

export type Installer = {
  /** Start listening for the browser's offer to install. */
  listen: (win: WindowLike) => void
  subscribe: (listener: () => void) => () => void
  /** Can the INSTALL button open the browser's install dialog right now? */
  canInstall: () => boolean
  /** Open the browser's install dialog. The browser allows this once per offer. */
  install: () => Promise<void>
}

function isInstallPrompt(event: object): event is InstallPromptEvent {
  return 'prompt' in event && typeof event.prompt === 'function'
}

export function createInstaller(): Installer {
  let offer: InstallPromptEvent | null = null
  const listeners = new Set<() => void>()
  const set = (next: InstallPromptEvent | null) => {
    offer = next
    for (const listener of listeners) listener()
  }

  return {
    listen(win) {
      win.addEventListener('beforeinstallprompt', (event) => {
        if (!isInstallPrompt(event)) return
        // Keep the browser's own small banner away: the INSTALL button is the way in.
        event.preventDefault()
        set(event)
      })
      win.addEventListener('appinstalled', () => set(null))
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    canInstall: () => offer !== null,
    async install() {
      const event = offer
      if (!event) return
      set(null)
      try {
        await event.prompt()
      } catch {
        // The browser would not show the dialog. Nothing to do: the button is gone until it offers again.
      }
    },
  }
}

/** The one installer of the running site. */
export const installer = createInstaller()

export function useCanInstall(source: Installer = installer): boolean {
  return useSyncExternalStore(source.subscribe, source.canInstall)
}

/** An iPhone, iPad or iPod touch. Recent iPads say they are a Mac, but a Mac has no touch screen. */
export function isIos(nav: { userAgent: string; maxTouchPoints?: number }): boolean {
  if (/iPhone|iPad|iPod/.test(nav.userAgent)) return true
  return /Macintosh/.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1
}

/** Is the site running as an installed app already? */
export function isStandalone(win: { matchMedia?: (query: string) => { matches: boolean } }, nav: object): boolean {
  // Safari on iPhone and iPad says so with its own navigator.standalone.
  if ('standalone' in nav && nav.standalone === true) return true
  return win.matchMedia?.('(display-mode: standalone)').matches ?? false
}
