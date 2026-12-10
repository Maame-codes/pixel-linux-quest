import { describe, expect, it } from 'vitest'

import { getLevelsByWorld } from '../content/levels'
import { defaultProgress, type Progress } from './progress'
import { formatCardDate, withPlayer, worldCardData, worldFinishedBy, worldFinishedOn } from './worldCard'

const DEC_8 = new Date(2026, 11, 8)

const done = (...ids: string[]): Record<string, true> => Object.fromEntries(ids.map((id) => [id, true as const]))
const ids = (world: number) => getLevelsByWorld(world).map((l) => l.id)

describe('formatCardDate', () => {
  it('writes day, short month and year, the same in every language setting', () => {
    expect(formatCardDate(DEC_8)).toBe('8 DEC 2026')
    expect(formatCardDate(new Date(2027, 0, 31))).toBe('31 JAN 2027')
  })
})

describe('worldCardData', () => {
  it('has the world name, the XP from all its levels and the date', () => {
    const card = worldCardData(3, DEC_8)
    const xp = getLevelsByWorld(3).reduce((sum, l) => sum + l.xp, 0)
    expect(card).toMatchObject({ world: 3, name: 'File Forest', xp, date: '8 DEC 2026' })
    expect(xp).toBeGreaterThan(0)
  })

  it('counts only that world, not bonus XP or other worlds', () => {
    const w1 = worldCardData(1, DEC_8)
    const w2 = worldCardData(2, DEC_8)
    expect(w1?.xp).toBe(getLevelsByWorld(1).reduce((sum, l) => sum + l.xp, 0))
    expect(w2?.xp).toBe(getLevelsByWorld(2).reduce((sum, l) => sum + l.xp, 0))
  })

  it('names the PNG after the world', () => {
    expect(worldCardData(3, DEC_8)?.fileName).toBe('pixel-linux-quest-world-3-file-forest.png')
    expect(worldCardData(1, DEC_8)?.fileName).toBe('pixel-linux-quest-world-1-penguin-island.png')
  })

  it('has a caption with the same facts in plain words', () => {
    const card = worldCardData(3, DEC_8)
    expect(card?.caption).toBe(`World 3, File Forest. ${card?.xp} XP earned. Finished on 8 December 2026.`)
  })

  it('describes the picture for screen readers, with the date written out', () => {
    const alt = worldCardData(3, DEC_8)?.alt ?? ''
    expect(alt).toContain('World 3, File Forest')
    expect(alt).toContain('8 December 2026')
    expect(alt).toMatch(/\d+ XP earned/)
    expect(alt).not.toMatch(/—/)
  })

  it('is null for a world that does not exist or has no levels yet', () => {
    expect(worldCardData(99, DEC_8)).toBeNull()
    for (const w of [4, 5, 6]) {
      if (getLevelsByWorld(w).length === 0) expect(worldCardData(w, DEC_8)).toBeNull()
    }
  })
})

describe('the optional name', () => {
  it('goes in the caption and the text alternative, never in the file name', () => {
    const card = worldCardData(3, DEC_8, '  Ada Lovelace ')
    expect(card?.player).toBe('Ada Lovelace')
    expect(card?.caption).toBe(`World 3, File Forest. Cleared by Ada Lovelace. ${card?.xp} XP earned. Finished on 8 December 2026.`)
    expect(card?.alt).toContain('Cleared by Ada Lovelace.')
    expect(card?.fileName).toBe('pixel-linux-quest-world-3-file-forest.png')
  })

  it('can be put on a card, changed and taken off again', () => {
    const plain = worldCardData(2, DEC_8)
    if (!plain) throw new Error('expected a card')
    expect(plain.player).toBe('')
    const named = withPlayer(plain, 'Grace')
    expect(named.caption).toContain('Cleared by Grace.')
    expect(withPlayer(named, ' ')).toEqual(plain)
  })

  it('never calls the card a certificate', () => {
    for (const w of [1, 2, 3]) {
      const card = worldCardData(w, DEC_8, 'Ada')
      expect(`${card?.caption} ${card?.alt} ${card?.fileName}`).not.toMatch(/certif/i)
    }
  })
})

describe('worldFinishedOn', () => {
  const ids = getLevelsByWorld(1).map((l) => l.id)
  const cleared = (clearedAt: Record<string, string>, done = ids): Progress => ({
    ...defaultProgress(),
    completed: Object.fromEntries(done.map((id) => [id, true as const])),
    clearedAt,
  })

  it('is null until every level of the world is cleared', () => {
    expect(worldFinishedOn(defaultProgress(), 1, DEC_8)).toBeNull()
    expect(worldFinishedOn(cleared({}, ids.slice(1)), 1, DEC_8)).toBeNull()
    expect(worldFinishedOn(cleared({}), 2, DEC_8)).toBeNull()
  })

  it('is the day the last of its levels was cleared', () => {
    const p = cleared({
      [ids[0]]: '2026-11-01T10:00:00.000Z',
      [ids[1]]: '2026-11-20T10:00:00.000Z',
      [ids[2]]: '2026-11-05T10:00:00.000Z',
    })
    expect(worldFinishedOn(p, 1, DEC_8)?.toISOString()).toBe('2026-11-20T10:00:00.000Z')
  })

  it('is today for a save from before dates were kept', () => {
    expect(worldFinishedOn(cleared({}), 1, DEC_8)).toBe(DEC_8)
  })
})

describe('worldFinishedBy', () => {
  it('is the world when its last level is cleared and the others are done', () => {
    const w3 = ids(3)
    expect(worldFinishedBy(done(...w3.slice(0, -1)), w3[w3.length - 1])).toBe(3)
    const w1 = ids(1)
    expect(worldFinishedBy(done(...w1.slice(0, -1)), w1[w1.length - 1])).toBe(1)
  })

  it('is null when an earlier level of that world is not done', () => {
    const w3 = ids(3)
    expect(worldFinishedBy(done(...w3.slice(1, -1)), w3[w3.length - 1])).toBeNull()
  })

  it('is null for any level but the last one', () => {
    const w3 = ids(3)
    expect(worldFinishedBy(done(...w3), w3[0])).toBeNull()
    expect(worldFinishedBy(done(...w3), w3[w3.length - 2])).toBeNull()
  })

  it('still shows on a replay of the last level', () => {
    const w2 = ids(2)
    expect(worldFinishedBy(done(...w2), w2[w2.length - 1])).toBe(2)
  })

  it('is null for an unknown level', () => {
    expect(worldFinishedBy({}, 'w9-l9-nope')).toBeNull()
  })
})
