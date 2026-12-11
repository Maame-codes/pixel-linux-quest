import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

import { arrival, jumpTo, movesFocus, type Place, type ScrollPoint } from '../game/scrollPlace'

/** Give the focus to something that is not a control, without a jump of its own. */
function focusQuietly(el: HTMLElement): void {
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

/** A section of a page starts at the top; one small thing (a glossary word) lands in the middle. */
function showSection(el: HTMLElement): void {
  const small = el.tagName !== 'SECTION' && el.getBoundingClientRect().height < window.innerHeight / 3
  el.scrollIntoView?.({ block: small ? 'center' : 'start' })
}

/**
 * Every change of address: a new page opens at the top (or at its #section),
 * Back and Forward put the visitor where they were on that page, and the
 * focus moves to the page's main heading so a screen reader announces it.
 * Always a jump, never an animation. Draws nothing.
 */
export function ScrollManager() {
  const location = useLocation()
  const nav = useNavigationType()
  const places = useRef(new Map<string, ScrollPoint>())
  const shown = useRef<Place | null>(null)
  const key = useRef(location.key)
  // True from a Back or Forward until its page is drawn. In between, the
  // browser may scroll the page that is on its way out: that is not the visitor.
  const leaving = useRef(false)

  // Remember where the visitor is on the page being shown.
  useEffect(() => {
    const remember = () => {
      if (!leaving.current) places.current.set(key.current, { x: window.scrollX, y: window.scrollY })
    }
    const onHistory = () => {
      leaving.current = true
    }
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('popstate', onHistory, true)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('popstate', onHistory, true)
    }
  }, [])

  useLayoutEffect(() => {
    const to: Place = { pathname: location.pathname, search: location.search, hash: location.hash, key: location.key }
    const from = shown.current
    shown.current = to
    key.current = to.key
    leaving.current = false
    const result = arrival(nav, to, from, places.current.get(to.key))
    if (result.kind === 'none') return

    const section = result.kind === 'section' ? document.getElementById(result.id) : null
    if (section) showSection(section)
    else if (result.kind === 'restore') jumpTo(result)
    else jumpTo({ x: 0, y: 0 })

    if (!movesFocus(result, from)) return
    const target = section ?? document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('h1')
    if (target) focusQuietly(target)
  }, [location, nav])

  return null
}
