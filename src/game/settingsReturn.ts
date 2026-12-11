// Where the settings page sends the visitor back to. The gear link puts the
// address it was clicked on in the router state; nothing is saved.

export type SettingsLinkState = { settingsFrom: string }

type Address = { pathname: string; search: string; hash: string }

/** The router state the gear link carries: the page it was clicked on. */
export function settingsLinkState(at: Address): SettingsLinkState {
  return { settingsFrom: `${at.pathname}${at.search}${at.hash}` }
}

/** The page to go back to, or null when the settings page was opened directly. Only a page of this site counts. */
export function settingsFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null
  const from = (state as { settingsFrom?: unknown }).settingsFrom
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return null
  if (from === '/settings' || from.startsWith('/settings?') || from.startsWith('/settings#')) return null
  return from
}

export type BackLink = { to: string; label: string }

/** The Back button of the settings page: the level, the page before, or the map. */
export function settingsBack(state: unknown): BackLink {
  const from = settingsFrom(state)
  if (from === null) return { to: '/map', label: 'Go to the map' }
  if (from.startsWith('/level/')) return { to: from, label: 'Back to the level' }
  return { to: from, label: 'Back' }
}
