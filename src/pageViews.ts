// Anonymous page view counting with Vercel Web Analytics: how many visits
// each page gets, with no cookies and nothing that identifies a person.
// Only the page address is counted, never what a player types or their
// progress. This file names the page being viewed.

const PAGES = ['/', '/intro', '/map', '/sandbox', '/badges', '/certificate', '/break', '/practice', '/review', '/recap', '/daily', '/explain', '/glossary', '/spellbook', '/settings']

/**
 * The page a path belongs to, so every level counts under one name:
 * "/level/w2-l4-dig-a-folder" is the route "/level/[id]". Addresses that are
 * not a page of the site all count as "/[not-found]", so a mistyped address
 * (which could hold anything) is never sent on as a route name.
 */
export function routeOf(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (path === '/embed') return path
  if (path === '/about') return path
  if (PAGES.includes(path)) return path
  if (path === '/faq') return path
  if (path === '/builder') return path
  if (path === '/syllabus') return path
  if (/^\/level\/[^/]+$/.test(path)) return '/level/[id]'
  if (/^\/cheatsheet\/[1-9]$/.test(path)) return '/cheatsheet/[world]'
  if (path === '/roadmap') return path
  if (path === '/privacy' || path === '/terms') return path
  if (/^\/skip\/[23]$/.test(path)) return '/skip/[world]'
  if (path === '/teachers') return path
  if (/^\/try\/[123]$/.test(path)) return '/try/[world]'
  if (path === '/whats-new') return path
  if (/^\/card\/[1-9]$/.test(path)) return '/card/[world]'
  return '/[not-found]'
}

/** The path to count: a real page as it is, anything else as "/[not-found]". */
export function countedPath(pathname: string): string {
  const route = routeOf(pathname)
  if (route === '/[not-found]') return route
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
}
