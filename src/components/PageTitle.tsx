import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { pageTitle } from '../game/pageTitle'

/**
 * Gives every page its own tab title, from its main heading
 * (src/game/pageTitle.ts). Draws nothing.
 */
export function PageTitle() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    const heading = document.querySelector('main h1') ?? document.querySelector('h1')
    document.title = pageTitle(pathname, heading?.textContent ?? '')
  }, [pathname])
  return null
}
