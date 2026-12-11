import { describe, expect, it } from 'vitest'

import { REPO_URL } from './site'

// "Wording that must stay true": on-screen text never names the maker. The
// only place a person's name may sit in the source is the GitHub address.
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '/index.html', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('the site presents itself as Pixel Linux Quest', () => {
  it('names no person anywhere in its source, apart from the GitHub address', () => {
    const owner = REPO_URL.split('/')[3]
    const name = owner.split('-')[0]
    expect(Object.keys(sources).length).toBeGreaterThan(100)
    for (const [file, text] of Object.entries(sources)) {
      expect(text.replaceAll(owner, '').toLowerCase(), file).not.toContain(name.toLowerCase())
    }
  })

  it('has no "made by", "built by" or "created by" a person', () => {
    for (const [file, text] of Object.entries(sources)) {
      const hits = text.match(/\b(made|built|created) by\b[^.\n]*/gi) ?? []
      for (const hit of hits) expect(hit, file).toMatch(/a newer version of Pixel Linux Quest|the builder|the shell|the engine/i)
    }
  })
})
