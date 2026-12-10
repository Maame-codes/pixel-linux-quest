// Site search: one box in the top menu that finds levels, commands and
// glossary words. Everything happens here, in the browser, on the content
// that is already loaded. What is typed is never saved and never sent.

import { GLOSSARY, glossaryId, type GlossaryEntry } from '../content/glossary'
import { LEVELS } from '../content/levels'
import type { Level } from '../content/types'
import { isLevelUnlocked, type Progress } from './progress'
import { spellbook, type SpellGroup } from './spellbook'

export type SearchKind = 'Level' | 'Command' | 'Glossary'

export type SearchResult = {
  /** Unique in a list of results: "level:w2-l4-dig-a-folder", "command:ls", "glossary:word-kernel". */
  id: string
  kind: SearchKind
  title: string
  /** One line under the title. */
  line: string
  /** Where the result goes. A locked level goes to the map, never past the lock. */
  to: string
  /** A level the learner may not open yet, or a command not unlocked yet. */
  locked: boolean
}

/** A result with the words it is found by. */
export type SearchEntry = SearchResult & {
  /** Names, in lower case: a match here ranks before a match in `texts`. */
  names: string[]
  /** Descriptions, in lower case. */
  texts: string[]
}

/** How many results the list shows at most. */
export const SEARCH_LIMIT = 8

/** The id a command's row has on the spellbook page. */
export function spellId(name: string): string {
  return `spell-${name}`
}

/** The id of a group's heading on the spellbook page. */
export function spellGroupId(index: number): string {
  return `spells-${index}`
}

/** A meaning or blurb as one plain line: the markdown marks taken out. */
function plain(text: string): string {
  return text.replace(/\*\*|`/g, '')
}

function levelEntry(level: Level, progress: Progress): SearchEntry {
  const open = isLevelUnlocked(progress, level.id)
  return {
    id: `level:${level.id}`,
    kind: 'Level',
    title: level.title,
    line: `World ${level.world}, level ${level.level}. ${level.blurb}`,
    to: open ? `/level/${level.id}` : '/map',
    locked: !open,
    names: [level.title.toLowerCase()],
    texts: [level.blurb.toLowerCase()],
  }
}

/**
 * The commands, as the spellbook shows them. An unlocked command is found by
 * its name and its one-line description. A locked one is a ??? there, so here
 * it is found only by its whole name, and the result says no more than the
 * spellbook does: ???, and where it unlocks.
 */
function commandEntries(groups: readonly SpellGroup[]): SearchEntry[] {
  return groups.flatMap((group, index) =>
    group.spells.map((spell): SearchEntry =>
      spell.unlocked
        ? {
            id: `command:${spell.name}`,
            kind: 'Command',
            title: spell.name,
            line: spell.summary,
            to: `/spellbook#${spellId(spell.name)}`,
            locked: false,
            names: [spell.name.toLowerCase()],
            texts: [spell.summary.toLowerCase()],
          }
        : {
            id: `command:${spell.name}`,
            kind: 'Command',
            title: '???',
            line: group.lockedHint,
            to: `/spellbook#${spellGroupId(index)}`,
            locked: true,
            names: [spell.name.toLowerCase()],
            texts: [],
          },
    ),
  )
}

function glossaryEntry(entry: GlossaryEntry): SearchEntry {
  const id = glossaryId(entry.term)
  return {
    id: `glossary:${id}`,
    kind: 'Glossary',
    title: entry.term,
    line: plain(entry.meaning),
    to: `/glossary#${id}`,
    locked: false,
    names: [entry.term, ...(entry.also ?? [])].map((word) => word.toLowerCase()),
    texts: [plain(entry.meaning).toLowerCase()],
  }
}

/** Everything the search can find, for this learner's progress: levels, then commands, then glossary words. */
export function buildSearchIndex(progress: Progress): SearchEntry[] {
  return [
    ...LEVELS.map((level) => levelEntry(level, progress)),
    ...commandEntries(spellbook(progress)),
    ...GLOSSARY.map(glossaryEntry),
  ]
}

/**
 * How well an entry answers the search text (lower is better), or null when
 * it does not: 0 a name is exactly it, 1 a name starts with it, 2 a name
 * contains it, 3 a description contains it.
 */
export function matchRank(entry: SearchEntry, q: string): number | null {
  if (entry.names.includes(q)) return 0
  // A locked command is only found by its whole name.
  if (entry.kind === 'Command' && entry.locked) return null
  if (entry.names.some((name) => name.startsWith(q))) return 1
  if (entry.names.some((name) => name.includes(q))) return 2
  if (entry.texts.some((text) => text.includes(q))) return 3
  return null
}

/** The best results for the search text, at most `limit`. Upper and lower case are the same. */
export function searchIndex(index: readonly SearchEntry[], query: string, limit = SEARCH_LIMIT): SearchResult[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!q) return []
  const found: { entry: SearchEntry; rank: number; at: number }[] = []
  index.forEach((entry, at) => {
    const rank = matchRank(entry, q)
    if (rank !== null) found.push({ entry, rank, at })
  })
  found.sort((a, b) => a.rank - b.rank || a.at - b.at)
  return found.slice(0, limit).map(({ entry }) => ({
    id: entry.id,
    kind: entry.kind,
    title: entry.title,
    line: entry.line,
    to: entry.to,
    locked: entry.locked,
  }))
}

/** Search the whole site for this learner. */
export function searchSite(progress: Progress, query: string, limit = SEARCH_LIMIT): SearchResult[] {
  return searchIndex(buildSearchIndex(progress), query, limit)
}

/** What a screen reader hears after typing: "3 results", "1 result", "No results". */
export function resultCountText(count: number): string {
  if (count === 0) return 'No results'
  return count === 1 ? '1 result' : `${count} results`
}
