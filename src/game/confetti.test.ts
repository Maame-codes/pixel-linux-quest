import { describe, expect, it } from 'vitest'

import {
  CONFETTI_COLOURS,
  FALL_PIECES,
  REST_PIECES,
  REST_STRIP,
  confettiLayout,
  seedFromText,
} from './confetti'

const SEEDS = [0, 1, 17, 12345, 0xffffffff, seedFromText('Nice work!')]

describe('confettiLayout', () => {
  it('gives the same pieces for the same seed', () => {
    expect(confettiLayout(42)).toEqual(confettiLayout(42))
  })

  it('gives different pieces for different seeds', () => {
    expect(confettiLayout(1)).not.toEqual(confettiLayout(2))
  })

  it('has the rest pieces first, then the falling ones', () => {
    const pieces = confettiLayout(7)
    expect(pieces).toHaveLength(REST_PIECES + FALL_PIECES)
    expect(pieces.slice(0, REST_PIECES).every((p) => p.kind === 'rest')).toBe(true)
    expect(pieces.slice(REST_PIECES).every((p) => p.kind === 'fall')).toBe(true)
  })

  it('makes as many pieces as asked for', () => {
    const pieces = confettiLayout(7, 3, 4)
    expect(pieces.filter((p) => p.kind === 'rest')).toHaveLength(3)
    expect(pieces.filter((p) => p.kind === 'fall')).toHaveLength(4)
  })

  it('keeps every piece inside the banner, so the page never scrolls sideways', () => {
    for (const seed of SEEDS) {
      for (const p of confettiLayout(seed)) {
        expect(p.left).toBeGreaterThanOrEqual(0)
        expect(p.left).toBeLessThanOrEqual(96)
      }
    }
  })

  it('keeps rest pieces in the strip above the heading', () => {
    for (const seed of SEEDS) {
      for (const p of confettiLayout(seed).filter((q) => q.kind === 'rest')) {
        expect(p.top).toBeGreaterThanOrEqual(REST_STRIP.from)
        expect(p.top + p.size).toBeLessThanOrEqual(REST_STRIP.to)
      }
    }
  })

  it('spreads each kind across the width, one piece per slot', () => {
    for (const seed of SEEDS) {
      const pieces = confettiLayout(seed)
      const rest = pieces.filter((p) => p.kind === 'rest')
      rest.forEach((p, i) => {
        const slot = 96 / rest.length
        expect(p.left).toBeGreaterThanOrEqual(Math.floor(i * slot * 10) / 10)
        expect(p.left).toBeLessThanOrEqual(Math.ceil((i + 1) * slot * 10) / 10)
      })
    }
  })

  it('uses only small squares in the confetti colours', () => {
    for (const seed of SEEDS) {
      for (const p of confettiLayout(seed)) {
        expect([6, 8]).toContain(p.size)
        expect(CONFETTI_COLOURS).toContain(p.colour)
      }
    }
  })

  it('is short: every piece has landed or gone within 4 seconds', () => {
    for (const seed of SEEDS) {
      for (const p of confettiLayout(seed)) {
        expect(p.delayMs).toBeGreaterThanOrEqual(0)
        expect(p.durationMs).toBeGreaterThan(0)
        expect(p.delayMs + p.durationMs).toBeLessThanOrEqual(4000)
      }
    }
  })
})

describe('seedFromText', () => {
  it('is stable and depends on the text', () => {
    expect(seedFromText('abc')).toBe(seedFromText('abc'))
    expect(seedFromText('abc')).not.toBe(seedFromText('abd'))
    expect(Number.isInteger(seedFromText(''))).toBe(true)
    expect(seedFromText('abc')).toBeGreaterThanOrEqual(0)
  })
})
