import { describe, expect, it } from 'vitest'

import { settingsBack, settingsFrom, settingsLinkState } from './settingsReturn'

describe('going back from the settings page', () => {
  it('carries the whole address the gear was clicked on', () => {
    expect(settingsLinkState({ pathname: '/level/w2-l4-dig-a-folder', search: '', hash: '' })).toEqual({
      settingsFrom: '/level/w2-l4-dig-a-folder',
    })
    expect(settingsLinkState({ pathname: '/glossary', search: '?a=1', hash: '#word-kernel' })).toEqual({
      settingsFrom: '/glossary?a=1#word-kernel',
    })
  })

  it('goes back to the level, by name', () => {
    expect(settingsBack({ settingsFrom: '/level/w1-l1-what-is-linux' })).toEqual({
      to: '/level/w1-l1-what-is-linux',
      label: 'Back to the level',
    })
  })

  it('goes back to any other page of the site', () => {
    expect(settingsBack({ settingsFrom: '/faq' })).toEqual({ to: '/faq', label: 'Back' })
  })

  it('offers the map when the page was opened directly', () => {
    expect(settingsBack(null)).toEqual({ to: '/map', label: 'Go to the map' })
    expect(settingsBack(undefined)).toEqual({ to: '/map', label: 'Go to the map' })
    expect(settingsBack({})).toEqual({ to: '/map', label: 'Go to the map' })
  })

  it('only takes a page of this site, and never the settings page itself', () => {
    expect(settingsFrom({ settingsFrom: 'https://example.com/' })).toBeNull()
    expect(settingsFrom({ settingsFrom: '//example.com/' })).toBeNull()
    expect(settingsFrom({ settingsFrom: 7 })).toBeNull()
    expect(settingsFrom({ settingsFrom: '/settings' })).toBeNull()
    expect(settingsFrom('/faq')).toBeNull()
  })
})
