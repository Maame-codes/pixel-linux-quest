import { describe, expect, it } from 'vitest'

import { LEVELS } from './index'

/** Primary sources only: manual pages, the GNU manuals and the kernel documentation. */
const ALLOWED_SITES = ['https://man7.org/', 'https://www.gnu.org/', 'https://www.kernel.org/', 'https://docs.kernel.org/']

const withSources = LEVELS.filter((level) => level.sources !== undefined)

describe('lesson sources', () => {
  it('some levels have sources', () => {
    expect(withSources.length).toBeGreaterThan(0)
  })

  it('a level that lists sources lists at least one, and none twice', () => {
    for (const level of withSources) {
      const sources = level.sources ?? []
      expect(sources.length, level.id).toBeGreaterThan(0)
      expect(new Set(sources.map((s) => s.url)).size, level.id).toBe(sources.length)
      expect(new Set(sources.map((s) => s.title)).size, level.id).toBe(sources.length)
    }
  })

  it('every link is https and starts with one of the allowed sites', () => {
    for (const level of withSources) {
      for (const source of level.sources ?? []) {
        const where = `${level.id}: ${source.url}`
        expect(source.url.startsWith('https://'), where).toBe(true)
        expect(
          ALLOWED_SITES.some((site) => source.url.startsWith(site)),
          where,
        ).toBe(true)
        expect(new URL(source.url).protocol, where).toBe('https:')
        expect(source.url, where).not.toMatch(/\s/)
      }
    }
  })

  it('a look-alike address is not an allowed site', () => {
    const allowed = (url: string) => ALLOWED_SITES.some((site) => url.startsWith(site))
    expect(allowed('https://man7.org/linux/man-pages/man1/ls.1.html')).toBe(true)
    expect(allowed('http://man7.org/linux/man-pages/man1/ls.1.html')).toBe(false)
    expect(allowed('https://man7.org.example.com/ls')).toBe(false)
    expect(allowed('https://www.gnu.org.example.com/')).toBe(false)
  })

  it('every title is tidy, has no dashes and says where the link goes', () => {
    for (const level of withSources) {
      for (const source of level.sources ?? []) {
        const where = `${level.id}: ${source.title}`
        expect(source.title.trim().length, where).toBeGreaterThan(0)
        expect(source.title.trim(), where).toBe(source.title)
        expect(source.title, where).not.toMatch(/[‒-―]/)
        const host = new URL(source.url).hostname.replace(/^www\./, '')
        expect(source.title.endsWith(`, ${host}`), where).toBe(true)
      }
    }
  })
})
