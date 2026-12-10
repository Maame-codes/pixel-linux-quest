import { describe, expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

describe('page view name of the syllabus', () => {
  it('counts the syllabus as its own page', () => {
    expect(routeOf('/syllabus')).toBe('/syllabus')
    expect(routeOf('/syllabus/')).toBe('/syllabus')
    expect(countedPath('/syllabus')).toBe('/syllabus')
  })

  it('does not count an address under it as a page', () => {
    expect(routeOf('/syllabus/1')).toBe('/[not-found]')
  })
})
