import { describe, expect, it } from 'vitest'

import { ICON_COLOURS, ICONS } from '../../components/iconData'
import { WORLDS } from '../../content/worlds'
import { C } from './palette'
import { CARD_H, CARD_SCALE, CARD_W, drawWorldCard, worldCardArt } from './worldCard'

/** Sweetie 16 and the site's two extra tones (deep, soft text). */
const SITE_PALETTE = new Set<string>([
  C.bg, C.deep, C.panel, C.panel2, C.blue, C.sky, C.cyan, C.white, C.soft,
  C.grey, C.slate, C.yellow, C.orange, C.lime, C.green, C.red, C.purple, C.teal,
])

function colours(world: number): Set<string> {
  const cv = worldCardArt(world)
  const seen = new Set<string>()
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    const c = cv.get(x, y)
    if (c) seen.add(c)
  }
  return seen
}

describe('worldCardArt', () => {
  it('is 200x105, painted to a 1200x630 card', () => {
    const cv = worldCardArt(3)
    expect([cv.width, cv.height]).toEqual([200, 105])
    expect([CARD_W * CARD_SCALE, CARD_H * CARD_SCALE]).toEqual([1200, 630])
  })

  it('fills every pixel with a Sweetie 16 colour, for every world', () => {
    for (const w of [1, 2, 3, 4, 5, 6]) {
      const cv = worldCardArt(w)
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
        expect(SITE_PALETTE.has(cv.get(x, y) ?? 'empty')).toBe(true)
      }
      for (const c of colours(w)) expect(SITE_PALETTE.has(c)).toBe(true)
    }
  })

  it('has Pip at double size: white belly and orange feet', () => {
    const cv = worldCardArt(3)
    // Pip is drawn at x 28, y 48; sprite row 9 col 6 is belly, row 14 col 4 is a foot.
    expect(cv.get(28 + 6 * 2, 48 + 9 * 2)).toBe(C.white)
    expect(cv.get(28 + 6 * 2 + 1, 48 + 9 * 2 + 1)).toBe(C.white)
    expect(cv.get(28 + 4 * 2, 48 + 14 * 2)).toBe(C.orange)
  })

  it('looks the same every time, and different for each world', () => {
    const a = worldCardArt(2)
    const b = worldCardArt(2)
    const c = worldCardArt(3)
    expect(a.toPaths()).toEqual(b.toPaths())
    expect(a.toPaths()).not.toEqual(c.toPaths())
  })

  it('keeps stars and confetti out of the text, so it stays readable', () => {
    const cv = worldCardArt(1)
    // The heading and the text column: only sky (and far hills at the very bottom).
    for (const w of [1, 2, 3, 4, 5, 6]) {
      const art = worldCardArt(w)
      for (let y = 5; y < 19; y++) for (let x = 36; x < 164; x++) expect(art.get(x, y)).toBe(C.bg)
      // The world name may use the full width; under it the landmark stands right of the text.
      for (let y = 21; y < 40; y++) for (let x = 64; x < 198; x++) expect(art.get(x, y)).toBe(C.bg)
      for (let y = 40; y < 72; y++) for (let x = 64; x < 148; x++) expect(art.get(x, y)).toBe(C.bg)
    }
    expect(cv.get(100, 30)).toBe(C.bg)
  })

  it('frames each card with a line in the world colour, and flies a flag in it', () => {
    for (const world of WORLDS) {
      const cv = worldCardArt(world.num)
      expect(cv.get(0, 0)).toBe(C.deep)
      for (const [x, y] of [[1, 1], [100, 1], [198, 50], [100, 103], [1, 60]]) expect(cv.get(x, y)).toBe(world.color)
      // The flag is 14x10, left of the pole at x 20, from y 40 (confetti may fall on its top rows).
      expect(cv.get(7, 45)).toBe(world.color)
    }
  })

  it('shows the world icon on both sides of the heading', () => {
    for (const world of WORLDS) {
      const cv = worldCardArt(world.num)
      ICONS[world.icon].forEach((row, j) => {
        ;[...row].forEach((ch, i) => {
          const colour = ICON_COLOURS[ch]
          if (!colour) return
          expect(cv.get(12 + i, 6 + j)).toBe(colour)
          expect(cv.get(176 + i, 6 + j)).toBe(colour)
        })
      })
    }
  })

  it('gives every world its own landmark, right of the text and standing on the ground', () => {
    const landmark = (world: number) => {
      const cv = worldCardArt(world)
      const rows: string[] = []
      for (let y = 40; y < 78; y++) {
        let row = ''
        for (let x = 150; x < 198; x++) row += `${cv.get(x, y)},`
        rows.push(row)
      }
      return rows.join('\n')
    }
    const seen = new Set([1, 2, 3, 4, 5, 6].map(landmark))
    expect(seen.size).toBe(6)
    // A few pixels that make each one what it is.
    expect(worldCardArt(1).get(177, 60)).toMatch(new RegExp(`${C.red}|${C.orange}`)) // palm trunk
    expect(worldCardArt(2).get(170, 70)).toBe(C.deep) // cave mouth
    expect(worldCardArt(3).get(172, 60)).toBe(C.green) // tallest pine
    expect(worldCardArt(4).get(167, 46)).toBe(C.white) // snow cap
    expect(worldCardArt(5).get(172, 65)).toBe(C.white) // snow house
    expect(worldCardArt(6).get(158, 60)).toBe(C.yellow) // castle tower
  })
})

describe('drawWorldCard', () => {
  function fakeContext() {
    const texts: { text: string; font: string; fill: string }[] = []
    const ctx = {
      font: '',
      fillStyle: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      imageSmoothingEnabled: true,
      fillRect() {},
      fillText(text: string) {
        texts.push({ text, font: this.font, fill: String(this.fillStyle) })
      },
      measureText(text: string) {
        // A stand-in for measuring: every glyph as wide as the font size, wider than the real font.
        return { width: text.length * parseInt(this.font.replace(/^700 /, ''), 10) }
      },
    }
    return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, raw: ctx }
  }

  it('writes the heading, world, name, XP and date in Chakra Petch', () => {
    const { ctx, texts, raw } = fakeContext()
    drawWorldCard(ctx, { world: 3, name: 'File Forest', xp: 240, date: '8 DEC 2026' })
    const words = texts.map((t) => t.text)
    for (const w of ['WORLD COMPLETE', 'WORLD 3', 'FILE FOREST', '240 XP', '8 DEC 2026', 'PIXEL LINUX QUEST']) {
      expect(words).toContain(w)
    }
    for (const t of texts) expect(t.font).toContain('"Chakra Petch"')
    expect(raw.imageSmoothingEnabled).toBe(false)
  })

  it('adds the player name when there is one, and leaves the row out when there is none', () => {
    const named = fakeContext()
    drawWorldCard(named.ctx, { world: 3, name: 'File Forest', xp: 240, date: '8 DEC 2026', player: ' Ada Lovelace ' })
    const words = named.texts.map((t) => t.text)
    for (const w of ['CLEARED BY', 'Ada Lovelace', '240 XP', '8 DEC 2026']) expect(words).toContain(w)

    for (const player of [undefined, '', '   ']) {
      const plain = fakeContext()
      drawWorldCard(plain.ctx, { world: 3, name: 'File Forest', xp: 240, date: '8 DEC 2026', player })
      expect(plain.texts.map((t) => t.text)).not.toContain('CLEARED BY')
    }
  })

  it('shrinks a long player name, and never writes "certificate" or "certified"', () => {
    const { ctx, texts } = fakeContext()
    const player = 'W'.repeat(40)
    drawWorldCard(ctx, { world: 1, name: 'Penguin Island', xp: 120, date: '1 JAN 2027', player })
    expect(parseInt((texts.find((t) => t.text === player)?.font ?? '').replace(/^700 /, ''), 10)).toBe(16)
    for (const t of texts) expect(t.text).not.toMatch(/certif/i)
  })

  it('draws the heading in yellow with a deep shadow, at 48px', () => {
    const { ctx, texts } = fakeContext()
    drawWorldCard(ctx, { world: 1, name: 'Penguin Island', xp: 120, date: '1 JAN 2027' })
    const heading = texts.filter((t) => t.text === 'WORLD COMPLETE')
    expect(heading.map((t) => t.fill)).toEqual([C.deep, C.yellow])
    expect(heading[1].font.startsWith('700 48px')).toBe(true)
  })

  it('shrinks a long world name to fit, in steps of 8px, never under 16px', () => {
    const { ctx, texts } = fakeContext()
    drawWorldCard(ctx, { world: 2, name: 'A very long world name indeed', xp: 10, date: '1 JAN 2027' })
    const name = texts.find((t) => t.text === 'A VERY LONG WORLD NAME INDEED')
    const size = parseInt((name?.font ?? '').replace(/^700 /, ''), 10)
    expect(size % 8).toBe(0)
    expect(size).toBeLessThan(40)
    expect(size).toBeGreaterThanOrEqual(16)
  })
})
