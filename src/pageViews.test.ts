import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe('page view names', () => {
  it('keeps the plain pages as they are', () => {
    for (const path of ['/', '/map', '/sandbox', '/break', '/daily', '/explain']) {
      expect(routeOf(path)).toBe(path)
      expect(countedPath(path)).toBe(path)
    }
    expect(routeOf('/map/')).toBe('/map')
    expect(countedPath('/map/')).toBe('/map')
  })

  it('counts every level under one route, with its own path', () => {
    expect(routeOf('/level/w2-l4-dig-a-folder')).toBe('/level/[id]')
    expect(countedPath('/level/w2-l4-dig-a-folder')).toBe('/level/w2-l4-dig-a-folder')
  })

  it('counts both skip-ahead tests under one route', () => {
    expect(routeOf('/skip/3')).toBe('/skip/[world]')
    expect(countedPath('/skip/2')).toBe('/skip/2')
    expect(routeOf('/skip/banana')).toBe('/[not-found]')
  })

  it('counts the try it for real pages under one route', () => {
    expect(routeOf('/try/1')).toBe('/try/[world]')
    expect(countedPath('/try/3')).toBe('/try/3')
    expect(routeOf('/try/3/')).toBe('/try/[world]')
    expect(routeOf('/try/4')).toBe('/[not-found]')
    expect(routeOf('/try/banana')).toBe('/[not-found]')
  })

  it('counts every world card under one route', () => {
    expect(routeOf('/card/3')).toBe('/card/[world]')
    expect(countedPath('/card/1')).toBe('/card/1')
    expect(routeOf('/card/banana')).toBe('/[not-found]')
  })

  it('never passes on an address that is not a page', () => {
    for (const path of ['/nope', '/level', '/level/a/b', '/map/secret-thing', '/someone@example.com']) {
      expect(routeOf(path), path).toBe('/[not-found]')
      expect(countedPath(path), path).toBe('/[not-found]')
    }
  })
})

describe('the list of pages', () => {
  it('has every route in App.tsx', async () => {
    const app = (await import('./App.tsx?raw')).default as string
    const paths = [...app.matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1])
    expect(paths.length).toBeGreaterThan(8)
    for (const path of paths) {
      if (path === '*') continue
      const sample = path.replace(':id', 'w1-l1-what-is-linux').replace(':world', '3')
      expect(routeOf(sample), path).not.toBe('/[not-found]')
    }
  })
})
