import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe('page view name of the FAQ', () => {
  it('counts /faq as its own page', () => {
    expect(routeOf('/faq')).toBe('/faq')
    expect(routeOf('/faq/')).toBe('/faq')
    expect(countedPath('/faq')).toBe('/faq')
    expect(routeOf('/faq/extra')).toBe('/[not-found]')
  })
})
