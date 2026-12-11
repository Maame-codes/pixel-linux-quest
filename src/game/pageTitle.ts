// The tab title of each page: "FAQ | Pixel Linux Quest". Pure; the component
// that sets it is src/components/PageTitle.tsx.
//
// The title comes from the page's one main heading, so a new page has a
// title of its own without doing anything. A few addresses are named here
// instead: the first page is the site's name alone, pages whose heading is a
// headline get their plain name, and pages that share a heading across
// worlds say which world.

export const SITE_NAME = 'Pixel Linux Quest'

/** Pages named by hand, because their heading is a headline and not a name. */
const NAMED: Record<string, string> = {
  '/about': 'About',
  '/map': 'Map',
}

/** Pages with one heading for every world: the title adds the world. */
const PER_WORLD = /^\/(?:try|cheatsheet)\/(\d+)$/

/** The name of the page at this address, given its main heading. Empty for the first page. */
export function pageName(pathname: string, heading: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (path === '/') return ''
  if (NAMED[path]) return NAMED[path]
  const name = heading.replace(/\s+/g, ' ').trim()
  const world = PER_WORLD.exec(path)
  if (world && name) return `${name}, World ${world[1]}`
  return name
}

/** The whole tab title. */
export function pageTitle(pathname: string, heading: string): string {
  const name = pageName(pathname, heading)
  return name ? `${name} | ${SITE_NAME}` : SITE_NAME
}
