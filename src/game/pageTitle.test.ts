import { describe, expect, it } from 'vitest'

import { pageName, pageTitle, SITE_NAME } from './pageTitle'

describe('the tab title of a page', () => {
  it('is the site name alone on the first page', () => {
    expect(pageTitle('/', 'Learn Linux the fun way.')).toBe('Pixel Linux Quest')
  })

  it('is the main heading, then the site name', () => {
    expect(pageTitle('/faq', 'FAQ')).toBe('FAQ | Pixel Linux Quest')
    expect(pageTitle('/level/w2-l4-dig-a-folder', 'Dig a Folder')).toBe('Dig a Folder | Pixel Linux Quest')
    expect(pageTitle('/no-such-page', 'This folder does not exist')).toBe('This folder does not exist | Pixel Linux Quest')
  })

  it('names the pages whose heading is a headline', () => {
    expect(pageTitle('/about', 'Linux should be fun to learn.')).toBe('About | Pixel Linux Quest')
    expect(pageTitle('/map', 'Your journey')).toBe('Map | Pixel Linux Quest')
  })

  it('says which world, where every world has the same heading', () => {
    expect(pageName('/cheatsheet/2', 'Cheat sheet')).toBe('Cheat sheet, World 2')
    expect(pageName('/try/3', 'Try it on a real computer')).toBe('Try it on a real computer, World 3')
    expect(pageName('/cheatsheet/1', 'Cheat sheet')).not.toBe(pageName('/cheatsheet/2', 'Cheat sheet'))
  })

  it('tidies spaces and a slash at the end of the address', () => {
    expect(pageName('/faq/', '  FAQ \n ')).toBe('FAQ')
    expect(pageName('/about/', 'x')).toBe('About')
  })

  it('falls back to the site name when a page has no heading', () => {
    expect(pageTitle('/somewhere', '')).toBe(SITE_NAME)
  })

  it('has no dash in it', () => {
    expect(pageTitle('/faq', 'FAQ')).not.toMatch(/[–—]/)
  })
})
