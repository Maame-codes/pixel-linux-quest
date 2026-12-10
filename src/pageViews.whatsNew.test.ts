import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe("page views: what's new", () => {
  it('counts the page under its own name', () => {
    expect(routeOf('/whats-new')).toBe('/whats-new')
    expect(routeOf('/whats-new/')).toBe('/whats-new')
    expect(countedPath('/whats-new')).toBe('/whats-new')
  })

  it('does not count anything below it as a page', () => {
    expect(routeOf('/whats-new/2026')).toBe('/[not-found]')
  })
})
