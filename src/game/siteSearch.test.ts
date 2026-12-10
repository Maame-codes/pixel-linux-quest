import { describe, expect, it } from 'vitest'

import { GLOSSARY, glossaryId } from '../content/glossary'
import { LEVELS } from '../content/levels'
import { defaultProgress, isLevelUnlocked, type Progress } from './progress'
import {
  buildSearchIndex,
  resultCountText,
  SEARCH_LIMIT,
  searchIndex,
  searchSite,
  spellGroupId,
  spellId,
  type SearchEntry,
} from './siteSearch'
import { spellbook } from './spellbook'

const fresh = defaultProgress()
const everything: Progress = {
  ...defaultProgress(),
  completed: Object.fromEntries(LEVELS.map((level) => [level.id, true])),
}

function entry(over: Partial<SearchEntry> & { id: string }): SearchEntry {
  return { kind: 'Glossary', title: over.id, line: '', to: '/glossary', locked: false, names: [], texts: [], ...over }
}

describe('the search index', () => {
  it('holds every level, every command and every glossary word, each once', () => {
    const index = buildSearchIndex(everything)
    const ids = index.map((e) => e.id)
    const spells = spellbook(everything).flatMap((g) => g.spells)
    expect(new Set(ids).size).toBe(ids.length)
    for (const level of LEVELS) expect(ids).toContain(`level:${level.id}`)
    for (const spell of spells) expect(ids).toContain(`command:${spell.name}`)
    for (const word of GLOSSARY) expect(ids).toContain(`glossary:${glossaryId(word.term)}`)
    expect(index.length).toBe(LEVELS.length + spells.length + GLOSSARY.length)
  })

  it('labels each result as a Level, a Command or a Glossary word', () => {
    const kinds = new Set(buildSearchIndex(everything).map((e) => e.kind))
    expect([...kinds].sort()).toEqual(['Command', 'Glossary', 'Level'])
  })

  it('has no long dash, and one line of plain text for each result', () => {
    for (const e of [...buildSearchIndex(everything), ...buildSearchIndex(fresh)]) {
      expect(e.title + e.line, e.id).not.toMatch(/[–—]/)
      expect(e.line, e.id).not.toMatch(/\*\*|`/)
      expect(e.line.trim(), e.id).not.toBe('')
    }
  })
})

describe('levels in the search', () => {
  it('a level the learner may open goes to the level', () => {
    const first = LEVELS[0]
    const [found] = searchSite(fresh, first.title)
    expect(found).toMatchObject({ kind: 'Level', title: first.title, to: `/level/${first.id}`, locked: false })
    expect(found.line).toContain(first.blurb)
  })

  it('a locked level is shown, marked locked, and goes to the map, never past the lock', () => {
    const index = buildSearchIndex(fresh)
    for (const level of LEVELS) {
      const e = index.find((x) => x.id === `level:${level.id}`)!
      const open = isLevelUnlocked(fresh, level.id)
      expect(e.locked, level.id).toBe(!open)
      expect(e.to, level.id).toBe(open ? `/level/${level.id}` : '/map')
    }
    const locked = LEVELS.find((level) => !isLevelUnlocked(fresh, level.id))!
    const found = searchSite(fresh, locked.title).find((r) => r.id === `level:${locked.id}`)!
    expect(found.locked).toBe(true)
    expect(found.to).toBe('/map')
  })

  it('follows the unlock rules: the next level in a world, and a world opened by skipping ahead', () => {
    const second = LEVELS.filter((l) => l.world === 1)[1]
    const afterOne: Progress = { ...fresh, completed: { [LEVELS[0].id]: true } }
    expect(searchSite(afterOne, second.title)[0]).toMatchObject({ to: `/level/${second.id}`, locked: false })

    const worldThree = LEVELS.filter((l) => l.world === 3)
    const skipped: Progress = { ...fresh, skippedTo: 3 }
    const index = buildSearchIndex(skipped)
    expect(index.find((e) => e.id === `level:${worldThree[0].id}`)).toMatchObject({ locked: false })
    expect(index.find((e) => e.id === `level:${worldThree[1].id}`)).toMatchObject({ locked: true, to: '/map' })
  })

  it('finds a level by its blurb', () => {
    for (const level of LEVELS) {
      expect(searchSite(everything, level.blurb, 1000).map((r) => r.id), level.id).toContain(`level:${level.id}`)
    }
  })
})

describe('commands in the search', () => {
  it('an unlocked command goes to its row in the spellbook, with its one-line description', () => {
    const [found] = searchSite(everything, 'ls')
    const spell = spellbook(everything)
      .flatMap((g) => g.spells)
      .find((s) => s.name === 'ls')!
    expect(found).toEqual({
      id: 'command:ls',
      kind: 'Command',
      title: 'ls',
      line: spell.summary,
      to: `/spellbook#${spellId('ls')}`,
      locked: false,
    })
  })

  it('finds an unlocked command by its description', () => {
    const spell = spellbook(everything)
      .flatMap((g) => g.spells)
      .find((s) => s.name === 'mkdir')!
    expect(searchSite(everything, spell.summary).map((r) => r.id)).toContain('command:mkdir')
  })

  it('a locked command shows as the spellbook shows it: ???, where it unlocks, and nothing else', () => {
    const groups = spellbook(fresh)
    const at = groups.findIndex((g) => g.spells.some((s) => s.name === 'ls'))
    const spell = groups[at].spells.find((s) => s.name === 'ls')!
    expect(spell.unlocked).toBe(false)

    const found = searchSite(fresh, 'ls').find((r) => r.id === 'command:ls')!
    expect(found).toEqual({
      id: 'command:ls',
      kind: 'Command',
      title: '???',
      line: groups[at].lockedHint,
      to: `/spellbook#${spellGroupId(at)}`,
      locked: true,
    })
    expect(found.line).not.toContain(spell.summary)
  })

  it('a locked command is found by its whole name only, never by a part of it or by its description', () => {
    const spell = spellbook(fresh)
      .flatMap((g) => g.spells)
      .find((s) => s.name === 'mkdir')!
    expect(spell.unlocked).toBe(false)
    const ids = (q: string) => searchSite(fresh, q, 1000).map((r) => r.id)
    expect(ids('mkdir')).toContain('command:mkdir')
    expect(ids('MkDir')).toContain('command:mkdir')
    expect(ids('mkd')).not.toContain('command:mkdir')
    expect(ids(spell.summary)).not.toContain('command:mkdir')
  })
})

describe('the glossary in the search', () => {
  it('a word goes to its place in the glossary', () => {
    const [found] = searchSite(fresh, 'kernel')
    expect(found).toMatchObject({ kind: 'Glossary', title: 'kernel', to: '/glossary#word-kernel', locked: false })
  })

  it('is found by another form of the word, and by its meaning', () => {
    const withAlso = GLOSSARY.find((e) => e.also && e.also.length > 0)!
    expect(searchSite(fresh, withAlso.also![0], 1000).map((r) => r.id)).toContain(`glossary:${glossaryId(withAlso.term)}`)
    expect(searchSite(fresh, 'Bourne Again', 1000).map((r) => r.title)).toContain('Bash')
  })
})

describe('ranking', () => {
  const index: SearchEntry[] = [
    entry({ id: 'text', names: ['zebra'], texts: ['all about the cat family'] }),
    entry({ id: 'contains', names: ['concatenate'] }),
    entry({ id: 'starts', names: ['catalogue'] }),
    entry({ id: 'exact', names: ['other', 'cat'] }),
    entry({ id: 'none', names: ['dog'], texts: ['barks'] }),
    entry({ id: 'starts-2', names: ['category'] }),
  ]

  it('puts an exact name first, then starts with, then contains, then descriptions', () => {
    expect(searchIndex(index, 'cat').map((r) => r.id)).toEqual(['exact', 'starts', 'starts-2', 'contains', 'text'])
  })

  it('does not care about capitals or spaces around the text', () => {
    expect(searchIndex(index, '  CaT ').map((r) => r.id)).toEqual(searchIndex(index, 'cat').map((r) => r.id))
  })

  it('gives nothing for an empty search, and nothing when nothing matches', () => {
    expect(searchIndex(index, '')).toEqual([])
    expect(searchIndex(index, '   ')).toEqual([])
    expect(searchIndex(index, 'giraffe')).toEqual([])
  })

  it('caps the list', () => {
    expect(SEARCH_LIMIT).toBe(8)
    expect(searchSite(everything, 'e')).toHaveLength(SEARCH_LIMIT)
    expect(searchSite(everything, 'e', 3)).toHaveLength(3)
    expect(searchIndex(index, 'cat', 2).map((r) => r.id)).toEqual(['exact', 'starts'])
  })

  it('gives results without the words they were found by', () => {
    expect(Object.keys(searchIndex(index, 'cat')[0]).sort()).toEqual(['id', 'kind', 'line', 'locked', 'title', 'to'])
  })

  it('with everything unlocked, the command comes first when its name is typed', () => {
    for (const name of ['ls', 'cd', 'find', 'chmod']) expect(searchSite(everything, name)[0].id).toBe(`command:${name}`)
  })
})

describe('the line a screen reader hears', () => {
  it('says how many results there are', () => {
    expect(resultCountText(0)).toBe('No results')
    expect(resultCountText(1)).toBe('1 result')
    expect(resultCountText(3)).toBe('3 results')
  })
})
