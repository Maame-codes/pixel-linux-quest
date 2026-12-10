import { describe, expect, it } from 'vitest'

import { faqParts, faqPlainText } from './faqText'

describe('FAQ answer text', () => {
  it('leaves plain text as one part', () => {
    expect(faqParts('Yes. It is free.')).toEqual([{ kind: 'text', text: 'Yes. It is free.' }])
    expect(faqParts('')).toEqual([])
  })

  it('reads bold words', () => {
    expect(faqParts('Choose **Check code**, then **Copy**.')).toEqual([
      { kind: 'text', text: 'Choose ' },
      { kind: 'strong', text: 'Check code' },
      { kind: 'text', text: ', then ' },
      { kind: 'strong', text: 'Copy' },
      { kind: 'text', text: '.' },
    ])
  })

  it('tells a page of the site from an outside address', () => {
    expect(faqParts('[The map](/map) and [the code](https://example.org/a#b).')).toEqual([
      { kind: 'page', text: 'The map', to: '/map' },
      { kind: 'text', text: ' and ' },
      { kind: 'outside', text: 'the code', href: 'https://example.org/a#b' },
      { kind: 'text', text: '.' },
    ])
  })

  it('keeps brackets that are not a link', () => {
    expect(faqParts('Settings (the gear button) [sic]')).toEqual([{ kind: 'text', text: 'Settings (the gear button) [sic]' }])
  })

  it('gives the text a reader sees', () => {
    expect(faqPlainText('Open **Settings**, or [read on](/recap).')).toBe('Open Settings, or read on.')
  })
})
