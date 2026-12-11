import { describe, expect, it } from 'vitest'

import { arrival, movesFocus, sectionId, type Place } from './scrollPlace'

const at = (pathname: string, hash = '', key = pathname + hash, search = ''): Place => ({ pathname, search, hash, key })

describe('where the window goes on a change of address', () => {
  it('starts a new page at the top', () => {
    expect(arrival('PUSH', at('/faq'), at('/'), undefined)).toEqual({ kind: 'top' })
    expect(arrival('REPLACE', at('/map'), at('/intro'), undefined)).toEqual({ kind: 'top' })
  })

  it('ignores where the old page was scrolled to, even if that address was seen before', () => {
    expect(arrival('PUSH', at('/faq'), at('/'), { x: 0, y: 1900 })).toEqual({ kind: 'top' })
  })

  it('goes to the section of an address with a #section', () => {
    expect(arrival('PUSH', at('/', '#worlds'), at('/about'), undefined)).toEqual({ kind: 'section', id: 'worlds' })
    expect(arrival('PUSH', at('/', '#worlds'), at('/'), undefined)).toEqual({ kind: 'section', id: 'worlds' })
  })

  it('puts the visitor back where they were with Back and Forward', () => {
    expect(arrival('POP', at('/'), at('/faq'), { x: 0, y: 1900 })).toEqual({ kind: 'restore', x: 0, y: 1900 })
  })

  it('starts at the top, or the section, when Back reaches a page with no saved place', () => {
    expect(arrival('POP', at('/'), at('/faq'), undefined)).toEqual({ kind: 'top' })
    expect(arrival('POP', at('/glossary', '#word-kernel'), at('/level/x'), undefined)).toEqual({
      kind: 'section',
      id: 'word-kernel',
    })
  })

  it('leaves the first page of a visit alone, so a reload keeps its place, unless it names a section', () => {
    expect(arrival('POP', at('/faq'), null, undefined)).toEqual({ kind: 'none' })
    expect(arrival('POP', at('/glossary', '#word-kernel'), null, undefined)).toEqual({ kind: 'section', id: 'word-kernel' })
  })

  it('does nothing for a link to the address already shown', () => {
    expect(arrival('PUSH', at('/map', '', 'b'), at('/map', '', 'a'), undefined)).toEqual({ kind: 'none' })
  })

  it('treats a different query as a new page', () => {
    expect(arrival('PUSH', at('/embed', '', 'b', '?task=ls-2'), at('/embed', '', 'a', '?task=ls-1'), undefined)).toEqual({
      kind: 'top',
    })
  })

  it('reads the id a hash names', () => {
    expect(sectionId('')).toBeNull()
    expect(sectionId('#')).toBeNull()
    expect(sectionId('#how-it-works')).toBe('how-it-works')
    expect(sectionId('#word-hidden%20file')).toBe('word-hidden file')
    expect(sectionId('#%E0%A4%A')).toBeNull()
  })

  it('moves the focus after a change of page, never on the first page of a visit', () => {
    expect(movesFocus({ kind: 'top' }, at('/'))).toBe(true)
    expect(movesFocus({ kind: 'restore', x: 0, y: 10 }, at('/'))).toBe(true)
    expect(movesFocus({ kind: 'section', id: 'worlds' }, null)).toBe(false)
    expect(movesFocus({ kind: 'none' }, at('/'))).toBe(false)
  })
})
