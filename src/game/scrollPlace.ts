// Where the window should be after a change of address. Pure: the component
// that scrolls and moves the focus is src/components/ScrollManager.tsx.

/** How the address changed: a link or a redirect (PUSH, REPLACE), or Back and Forward (POP). */
export type NavKind = 'POP' | 'PUSH' | 'REPLACE'

export type Place = { pathname: string; search: string; hash: string; key: string }

export type ScrollPoint = { x: number; y: number }

export type Arrival =
  /** Leave the window alone. */
  | { kind: 'none' }
  /** A new page: start at the top. */
  | { kind: 'top' }
  /** An address with a #section: go to that section. */
  | { kind: 'section'; id: string }
  /** Back or Forward: where the visitor was on that page. */
  | { kind: 'restore'; x: number; y: number }

/** The id a #hash names, or null. A hash that cannot be decoded names nothing. */
export function sectionId(hash: string): string | null {
  const raw = hash.replace(/^#/, '')
  if (!raw) return null
  try {
    return decodeURIComponent(raw)
  } catch {
    return null
  }
}

/**
 * What to do on arriving at `to`.
 * - The first page of a visit: only a #section is acted on, so a reload keeps
 *   the place the browser restores.
 * - Back and Forward: the saved place on that page, or its start.
 * - A link to the address already shown (only its state changed): nothing.
 * - Anything else: the #section, or the top.
 */
export function arrival(nav: NavKind, to: Place, from: Place | null, saved: ScrollPoint | undefined): Arrival {
  const id = sectionId(to.hash)
  const start: Arrival = id ? { kind: 'section', id } : { kind: 'top' }
  if (from === null) return id ? start : { kind: 'none' }
  if (nav === 'POP') return saved ? { kind: 'restore', x: saved.x, y: saved.y } : start
  if (from.pathname === to.pathname && from.search === to.search && from.hash === to.hash) return { kind: 'none' }
  return start
}

/** After a change of page the focus moves to its main heading; not on the first page of a visit. */
export function movesFocus(result: Arrival, from: Place | null): boolean {
  return from !== null && result.kind !== 'none'
}

/** Put the window at a point, at once: a jump, never an animation. */
export function jumpTo(point: ScrollPoint): void {
  const page = document.scrollingElement ?? document.documentElement
  page.scrollLeft = point.x
  page.scrollTop = point.y
}
