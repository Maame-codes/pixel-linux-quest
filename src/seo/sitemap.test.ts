import appSource from '../App.tsx?raw'
import { LEVELS } from '../content/levels'
import { TRY_WORLDS } from '../content/tryIt'
import { SITE_URL } from '../site'
import { NOT_LISTED, robotsTxt, routePaths, sitemapPaths, sitemapXml } from './sitemap'

const DATA = { levelIds: LEVELS.map((level) => level.id), tryWorlds: TRY_WORLDS.map((entry) => entry.world) }

const SAMPLE = `
  <Routes>
    <Route path="/" element={<TitlePage />} />
    <Route path="/map" element={<MapPage />} />
    <Route path="/level/:id" element={<LevelPage />} />
    <Route path="/try/:world" element={<TryItPage />} />
    <Route path="/card/:world" element={<WorldCardPage />} />
    <Route path="/embed" element={<EmbedPage />} />
    <Route path="/practice" element={<PracticePage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
`
const SAMPLE_DATA = { levelIds: ['w1-l1-a', 'w2-l1-b'], tryWorlds: [1, 2] }

/** True when a route of the app answers this address. */
function isRoute(routes: string[], path: string): boolean {
  return routes
    .filter((route) => route !== '*')
    .some((route) => new RegExp(`^${route.replace(/:[A-Za-z]+/g, '[^/]+')}$`).test(path))
}

describe('routePaths', () => {
  it('reads every route of the app', () => {
    const routes = routePaths(appSource)
    expect(routes).toContain('/')
    expect(routes).toContain('/map')
    expect(routes).toContain('/level/:id')
    expect(routes).toContain('*')
    expect(routes.length).toBe(appSource.split('<Route ').length - 1)
  })

  it('reads a sample in order', () => {
    expect(routePaths(SAMPLE)).toEqual(['/', '/map', '/level/:id', '/try/:world', '/card/:world', '/embed', '/practice', '*'])
  })

  it('refuses a route it cannot read, so no page is missed in silence', () => {
    expect(() => routePaths('<Route path={ABOUT} element={<AboutPage />} />')).toThrow(/cannot read/)
    expect(() => routePaths('<Route index element={<TitlePage />} />')).toThrow(/cannot read/)
    expect(() => routePaths('<Route path="about" element={<AboutPage />} />')).toThrow(/does not start/)
  })
})

describe('sitemapPaths, for the real app', () => {
  const routes = routePaths(appSource)
  const paths = sitemapPaths(appSource, DATA)

  it('lists only addresses that are a real route', () => {
    for (const path of paths) expect(isRoute(routes, path), path).toBe(true)
  })

  it('lists no address with a parameter left in it, and none twice', () => {
    for (const path of paths) expect(path).toMatch(/^\/[a-z0-9/-]*$/)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('never lists /embed or the not-found route', () => {
    expect(paths).not.toContain('/embed')
    expect(paths).not.toContain('*')
    expect(paths).not.toContain('/*')
  })

  it('leaves out the pages that need saved progress', () => {
    for (const path of ['/practice', '/review', '/certificate', '/recap']) expect(paths).not.toContain(path)
    expect(paths.some((path) => path.startsWith('/card/') || path.startsWith('/skip/'))).toBe(false)
  })

  it('lists the title page, the map and the tool pages', () => {
    for (const path of ['/', '/map', '/sandbox', '/daily', '/explain', '/glossary', '/spellbook', '/roadmap']) {
      expect(paths).toContain(path)
    }
  })

  it('lists every level', () => {
    expect(LEVELS.length).toBeGreaterThan(0)
    for (const level of LEVELS) expect(paths).toContain(`/level/${level.id}`)
  })

  it('lists the try-it page of every world that has one', () => {
    expect(TRY_WORLDS.length).toBeGreaterThan(0)
    for (const entry of TRY_WORLDS) expect(paths).toContain(`/try/${entry.world}`)
  })

  it('every page that is left out by name is still a route (no stale entry)', () => {
    for (const path of Object.keys(NOT_LISTED)) expect(routes, path).toContain(path)
  })
})

describe('sitemapPaths, for a sample app', () => {
  it('lists plain routes, levels and try-it pages', () => {
    expect(sitemapPaths(SAMPLE, SAMPLE_DATA)).toEqual(['/', '/map', '/level/w1-l1-a', '/level/w2-l1-b', '/try/1', '/try/2'])
  })

  it('picks up a new page by itself', () => {
    const withNewPage = SAMPLE.replace('<Route path="*"', '<Route path="/made-up-page" element={<MadeUpPage />} />\n    <Route path="*"')
    expect(sitemapPaths(withNewPage, SAMPLE_DATA)).toContain('/made-up-page')
  })

  it('does not pick up a new page with a parameter', () => {
    const withNewPage = SAMPLE.replace('<Route path="*"', '<Route path="/made-up/:thing" element={<MadeUpPage />} />\n    <Route path="*"')
    expect(sitemapPaths(withNewPage, SAMPLE_DATA).some((path) => path.startsWith('/made-up'))).toBe(false)
  })

  it('lists no level when the app has no level route', () => {
    expect(sitemapPaths('<Route path="/" element={<TitlePage />} />', SAMPLE_DATA)).toEqual(['/'])
  })
})

describe('sitemapXml', () => {
  const xml = sitemapXml(SITE_URL, sitemapPaths(appSource, DATA))

  it('is well-formed XML in the sitemap format', () => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    expect(doc.querySelector('parsererror')).toBeNull()
    expect(doc.documentElement.nodeName).toBe('urlset')
    expect(doc.documentElement.namespaceURI).toBe('http://www.sitemaps.org/schemas/sitemap/0.9')
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(true)
  })

  it('has one full address for each page, on the site address', () => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    const locs = [...doc.querySelectorAll('url > loc')].map((loc) => loc.textContent)
    expect(locs).toEqual(sitemapPaths(appSource, DATA).map((path) => SITE_URL + path))
    expect(locs).toContain(`${SITE_URL}/`)
  })

  it('follows a change of address', () => {
    expect(sitemapXml('https://example.org', ['/', '/map'])).toContain('<loc>https://example.org/map</loc>')
  })

  it('gives no date, as the build has no true one', () => {
    expect(xml).not.toContain('lastmod')
  })

  it('escapes what XML needs escaped', () => {
    const odd = sitemapXml('https://example.org', ['/a&b', "/it's", '/<x>'])
    expect(odd).toContain('<loc>https://example.org/a&amp;b</loc>')
    expect(odd).toContain('<loc>https://example.org/it&apos;s</loc>')
    expect(odd).toContain('<loc>https://example.org/%3Cx%3E</loc>')
    expect(new DOMParser().parseFromString(odd, 'application/xml').querySelector('parsererror')).toBeNull()
  })
})

describe('robotsTxt', () => {
  it('allows everything and points to the sitemap', () => {
    expect(robotsTxt(SITE_URL)).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
  })

  it('blocks nothing', () => {
    expect(robotsTxt(SITE_URL)).not.toContain('Disallow')
  })
})
