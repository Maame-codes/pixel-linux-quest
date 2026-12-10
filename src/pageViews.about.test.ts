import { expect, it } from 'vitest'

import { countedPath, routeOf } from './pageViews'

it('counts the About page under its own name', () => {
  expect(routeOf('/about')).toBe('/about')
  expect(routeOf('/about/')).toBe('/about')
  expect(countedPath('/about')).toBe('/about')
  expect(routeOf('/about/me')).toBe('/[not-found]')
})
