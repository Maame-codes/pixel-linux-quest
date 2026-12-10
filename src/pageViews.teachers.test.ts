import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe('page views: the For teachers page', () => {
  it('counts /teachers as its own page', () => {
    expect(routeOf('/teachers')).toBe('/teachers')
    expect(routeOf('/teachers/')).toBe('/teachers')
    expect(countedPath('/teachers/')).toBe('/teachers')
  })

  it('does not count anything under it', () => {
    expect(routeOf('/teachers/worksheet')).toBe('/[not-found]')
  })
})
