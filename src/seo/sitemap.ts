// robots.txt and sitemap.xml, for search engines. Both are written when the
// site is built (see vite.config.ts). This file has no browser or Node code
// in it, only text and pure functions, so the build and the tests can both
// use it.
//
// The sitemap has one source: the routes of the app, read from the text of
// src/App.tsx. A new page with a plain address is listed by itself. A page
// that should stay out is named in NOT_LISTED below, with the reason.

/**
 * Pages with a plain address that are left out of the sitemap.
 * Nothing here is hidden: robots.txt allows every address. These are only
 * poor pages to land on from a search.
 */
export const NOT_LISTED: Record<string, string> = {
  '/embed': 'made to sit in an iframe on another page, with no menu and no way around the site',
  '/practice': 'needs saved progress: a round is built from the mistakes counted in this browser',
  '/review': 'needs saved progress: reviews come from the levels cleared in this browser',
  '/certificate': 'needs saved progress: the certificate is earned by clearing every level',
  '/recap': 'needs saved progress: it shows the recap of cleared levels only',
  '/settings': 'the settings of this browser: nothing to read, and the page asks search engines not to list it',
}

/** The route that catches every address that is not a page. */
const NOT_FOUND = '*'

/**
 * Every `path` of a `<Route>` in the source of App.tsx, in order.
 * It reads `path="..."` only. A route written another way is an error, so a
 * page can never be missed without the build and the tests saying so.
 */
export function routePaths(appSource: string): string[] {
  const routes = appSource.match(/<Route\b[^>]*>/g) ?? []
  return routes.map((route) => {
    const path = /\spath=(["'])(.*?)\1/.exec(route)?.[2]
    if (path === undefined) throw new Error(`sitemap: cannot read the path of ${route}`)
    if (path !== NOT_FOUND && !path.startsWith('/')) throw new Error(`sitemap: the path "${path}" does not start with /`)
    return path
  })
}

/** True for a route with a part that changes, like /level/:id. */
function hasParameter(path: string): boolean {
  return path.includes(':') || path.includes('*')
}

/** What the sitemap needs to know besides the routes. */
export type SitemapData = {
  /** The id of every level, in play order. */
  levelIds: string[]
  /** The worlds that have a "Try it on a real computer" page. */
  tryWorlds: number[]
}

/**
 * The addresses in the sitemap, each starting with a slash:
 * every route with a plain address that is not in NOT_LISTED, then every
 * level and every "Try it for real" page (when the app has those routes).
 * Other routes with a parameter (/skip/:world, /card/:world) are left out:
 * they need saved progress.
 */
export function sitemapPaths(appSource: string, data: SitemapData): string[] {
  const routes = routePaths(appSource)
  const plain = routes.filter((path) => !hasParameter(path) && !(path in NOT_LISTED))
  const levels = routes.includes('/level/:id') ? data.levelIds.map((id) => `/level/${id}`) : []
  const tryIt = routes.includes('/try/:world') ? data.tryWorlds.map((world) => `/try/${world}`) : []
  return [...new Set([...plain, ...levels, ...tryIt])]
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

/**
 * The text of /sitemap.xml. `siteUrl` has no trailing slash (SITE_URL).
 * There is no lastmod: the build has no true date for a page.
 */
export function sitemapXml(siteUrl: string, paths: string[]): string {
  const urls = paths.map((path) => `  <url><loc>${escapeXml(encodeURI(siteUrl + path))}</loc></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

/** The text of /robots.txt: every address may be read, and where the sitemap is. */
export function robotsTxt(siteUrl: string): string {
  return ['User-agent: *', 'Allow: /', '', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join('\n')
}
