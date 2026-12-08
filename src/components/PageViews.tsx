import { Analytics } from '@vercel/analytics/react'
import { useLocation } from 'react-router-dom'

import { countedPath, routeOf } from '../pageViews'

/**
 * Counts anonymous page views with Vercel Web Analytics (no cookies), on the
 * first page and on every page change. Only on the built site: nothing is
 * loaded in development or in tests. If the script is blocked, for example
 * by an ad blocker, the site carries on as usual.
 */
export function PageViews() {
  const { pathname } = useLocation()
  if (!import.meta.env.PROD) return null
  return <Analytics mode="production" route={routeOf(pathname)} path={countedPath(pathname)} />
}
