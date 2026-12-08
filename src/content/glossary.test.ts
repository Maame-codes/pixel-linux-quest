import { describe, expect, it } from 'vitest'

import { findGlossaryEntry, GLOSSARY, glossaryId, searchGlossary } from './glossary'
import { LEVELS } from './levels'

describe('glossary', () => {
  it('has the words the lessons lean on', () => {
    for (const word of ['kernel', 'distribution', 'shell', 'terminal', 'root', 'path', 'permissions']) {
      expect(findGlossaryEntry(word), word).not.toBeNull()
    }
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(30)
  })

  it('is in alphabetical order', () => {
    const terms = GLOSSARY.map((e) => e.term.toLowerCase())
    expect(terms).toEqual([...terms].sort((a, b) => a.localeCompare(b)))
  })

  it('gives every word, and every other form, to exactly one entry', () => {
    const words = GLOSSARY.flatMap((e) => [e.term, ...(e.also ?? [])]).map((w) => w.toLowerCase())
    expect(new Set(words).size).toBe(words.length)
    const ids = GLOSSARY.map((e) => glossaryId(e.term))
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^word(-[a-z0-9]+)+$/)
  })

  it('keeps every meaning short: one to three sentences, with balanced backticks', () => {
    for (const entry of GLOSSARY) {
      const plain = entry.meaning.replace(/`[^`]*`/g, 'code')
      expect(plain, entry.term).not.toContain('`')
      const sentences = plain.split(/[.!?](?:\s|$)/).filter((s) => s.trim())
      expect(sentences.length, entry.term).toBeLessThanOrEqual(3)
      expect(entry.meaning.length, entry.term).toBeLessThanOrEqual(230)
      expect(entry.meaning.trim().endsWith('.'), entry.term).toBe(true)
    }
  })

  it('finds a word whatever its case or form', () => {
    expect(findGlossaryEntry('Directories')?.term).toBe('directory')
    expect(findGlossaryEntry(' distro ')?.term).toBe('distribution')
    expect(findGlossaryEntry('Linux kernel')?.term).toBe('kernel')
    expect(findGlossaryEntry('no recycle bin')).toBeNull()
  })

  it('makes ids that work in a link', () => {
    expect(glossaryId('home directory')).toBe('word-home-directory')
    expect(glossaryId('GNU/Linux')).toBe('word-gnu-linux')
  })

  it('searches words, other forms and meanings', () => {
    expect(searchGlossary('')).toHaveLength(GLOSSARY.length)
    expect(searchGlossary('KERN').map((e) => e.term)).toContain('kernel')
    expect(searchGlossary('folder').map((e) => e.term)).toContain('directory')
    expect(searchGlossary('zzzz')).toEqual([])
  })

  it('is linked from the lessons: many bold words lead to an entry', () => {
    const linked = new Set<string>()
    const levelsWithLinks = new Set<string>()
    for (const level of LEVELS) {
      for (const page of level.lessonPages) {
        for (const [, word] of page.replace(/`[^`]+`/g, '').matchAll(/\*\*([^*]+)\*\*/g)) {
          const entry = findGlossaryEntry(word)
          if (entry) {
            linked.add(entry.term)
            levelsWithLinks.add(level.id)
          }
        }
      }
    }
    expect(linked.size).toBeGreaterThanOrEqual(20)
    expect(levelsWithLinks.size).toBeGreaterThanOrEqual(8)
  })
})
