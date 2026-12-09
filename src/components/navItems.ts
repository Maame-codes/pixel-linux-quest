/** One link of the top menu. */
export type NavLinkItem = { label: string; to: string }

/** A top menu entry: a link, or a small menu of links. */
export type NavEntry =
  | ({ kind: 'link' } & NavLinkItem)
  | { kind: 'menu'; label: string; items: readonly NavLinkItem[]; /** Other pages that count as "in" this menu. */ also?: readonly string[] }

export const PRACTICE_MENU: readonly NavLinkItem[] = [
  { label: 'Daily Terminal', to: '/daily' },
  { label: 'Review', to: '/review' },
  { label: 'Sandbox', to: '/sandbox' },
]

export const TOOLS_MENU: readonly NavLinkItem[] = [
  { label: 'Explain a Command', to: '/explain' },
  { label: 'Spellbook', to: '/spellbook' },
  { label: 'Glossary', to: '/glossary' },
  { label: 'Try it for real', to: '/try/1' },
  { label: 'Recaps', to: '/recap' },
  { label: 'Replay Story', to: '/intro' },
  { label: 'Roadmap', to: '/roadmap' },
]

export const NAV: readonly NavEntry[] = [
  { kind: 'link', label: 'Map', to: '/map' },
  { kind: 'menu', label: 'Practice', items: PRACTICE_MENU, also: ['/practice'] },
  { kind: 'menu', label: 'Tools', items: TOOLS_MENU },
  { kind: 'link', label: 'Badges', to: '/badges' },
  { kind: 'link', label: 'Break room', to: '/break' },
]

/** Pages that light up a top menu link without being that link. */
const ALSO_LINK: Readonly<Record<string, readonly string[]>> = {
  '/map': ['/skip'],
  '/badges': ['/certificate'],
}

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`)

/** Is this the entry of the page the player is on? It gets the yellow underline. */
export function isCurrentEntry(entry: NavEntry, pathname: string): boolean {
  if (entry.kind === 'link') {
    return under(pathname, entry.to) || (ALSO_LINK[entry.to] ?? []).some((p) => under(pathname, p))
  }
  return entry.items.some((item) => under(pathname, item.to)) || (entry.also ?? []).some((p) => under(pathname, p))
}
