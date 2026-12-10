import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe('page view names for the cheat sheets', () => {
  it('counts every cheat sheet under one route, with its own path', () => {
    expect(routeOf('/cheatsheet/1')).toBe('/cheatsheet/[world]')
    expect(routeOf('/cheatsheet/9')).toBe('/cheatsheet/[world]')
    expect(routeOf('/cheatsheet/3/')).toBe('/cheatsheet/[world]')
    expect(countedPath('/cheatsheet/2')).toBe('/cheatsheet/2')
  })

  it('counts anything else as not found', () => {
    for (const path of ['/cheatsheet', '/cheatsheet/0', '/cheatsheet/10', '/cheatsheet/banana', '/cheatsheet/2/x']) {
      expect(routeOf(path), path).toBe('/[not-found]')
    }
  })
})
