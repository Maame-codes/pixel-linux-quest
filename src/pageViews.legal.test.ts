import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe('page views of the privacy and terms pages', () => {
  it('counts each under its own name', () => {
    expect(routeOf('/privacy')).toBe('/privacy')
    expect(routeOf('/terms')).toBe('/terms')
    expect(routeOf('/privacy/')).toBe('/privacy')
    expect(countedPath('/terms/')).toBe('/terms')
  })

  it('does not count look-alike addresses as pages', () => {
    expect(routeOf('/privacy/more')).toBe('/[not-found]')
    expect(routeOf('/term')).toBe('/[not-found]')
  })
})
