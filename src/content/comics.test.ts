import { describe, expect, it } from 'vitest'

import { comicPicture, comicPictureNames } from '../game/comicPictures'
import { COMIC_PICTURE, COMICS, getComic, panelText } from './comics'
import { LEVELS } from './levels'

// The supplied pictures, and the copies the app uses, as data addresses: the
// same text means the same bytes.
const SUPPLIED = import.meta.glob<string>('/design-reference/knowledge-breaks/scenes/*.png', {
  eager: true,
  import: 'default',
  query: '?inline',
})
const USED = import.meta.glob<string>('/src/assets/comics/*.png', { eager: true, import: 'default', query: '?inline' })
const fileName = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/** Width and height from a PNG's header, read from its data address. */
function pngSize(dataUrl: string): { width: number; height: number } {
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0))
  const view = new DataView(bytes.buffer)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

describe('the pictures', () => {
  it('are the supplied files, byte for byte, and nothing else', () => {
    const supplied = Object.fromEntries(Object.entries(SUPPLIED).map(([path, data]) => [fileName(path), data]))
    const used = Object.fromEntries(Object.entries(USED).map(([path, data]) => [fileName(path), data]))
    expect(Object.keys(supplied).length).toBeGreaterThanOrEqual(8)
    expect(Object.keys(used).sort()).toEqual(Object.keys(supplied).sort())
    for (const name of Object.keys(supplied)) expect(used[name] === supplied[name], name).toBe(true)
  })

  it('are all 528 by 304', () => {
    for (const [path, data] of Object.entries(USED)) expect(pngSize(data), path).toEqual(COMIC_PICTURE)
  })

  it('every panel names a picture there is a file for', () => {
    for (const comic of COMICS) {
      for (const panel of comic.panels) {
        expect(comicPictureNames(), `${comic.id}: ${panel.picture}`).toContain(panel.picture)
        expect(comicPicture(panel.picture)).toBeTruthy()
      }
    }
  })
})

describe('the comics', () => {
  it('have four panels, each with alt text and either a caption or one bubble', () => {
    for (const comic of COMICS) {
      expect(comic.panels, comic.id).toHaveLength(4)
      for (const panel of comic.panels) {
        expect(panel.alt.trim().length, comic.id).toBeGreaterThan(20)
        expect(['caption', 'bubble']).toContain(panel.words.kind)
        expect(panel.words.text.trim()).not.toBe('')
        if (panel.words.kind === 'bubble') {
          expect(panel.words.speaker).not.toBe('')
          expect(['left', 'right']).toContain(panel.words.side)
        }
      }
      expect(comic.point.trim()).not.toBe('')
      expect(comic.title.trim()).not.toBe('')
    }
  })

  it('have ids and fact card numbers of their own, counted from 1', () => {
    expect(new Set(COMICS.map((c) => c.id)).size).toBe(COMICS.length)
    expect(COMICS.map((c) => c.card)).toEqual(COMICS.map((_, i) => i + 1))
  })

  it('use no em dash or en dash', () => {
    for (const comic of COMICS) {
      const words = [comic.title, comic.point, ...comic.panels.flatMap((p) => [p.alt, panelText(p)])].join(' ')
      expect(words, comic.id).not.toMatch(/[–—]/)
    }
  })

  it('a screen sits inside its picture and keeps its words short enough to fit', () => {
    for (const comic of COMICS) {
      for (const { screen } of comic.panels) {
        if (!screen) continue
        expect(screen.box.x + screen.box.w).toBeLessThanOrEqual(COMIC_PICTURE.width)
        expect(screen.box.y + screen.box.h).toBeLessThanOrEqual(COMIC_PICTURE.height)
        expect(screen.lines.length).toBeLessThanOrEqual(5)
        for (const line of screen.lines) expect(line.length).toBeLessThanOrEqual(30)
      }
    }
  })

  it('the words of the 1991 post are exactly a part of what was posted', () => {
    // Checked against the post itself (see the sources at the top of comics.ts).
    const posted = "I'm doing a (free) operating system (just a hobby, won't be big and professional like gnu) for 386(486) AT clones."
    const screen = getComic('a-hobby-in-helsinki')?.panels[1].screen
    const quoted = screen?.lines.slice(2).join(' ').replace(/"/g, '')
    expect(quoted).toBe("just a hobby, won't be big and professional")
    expect(posted).toContain(quoted)
    expect(screen?.lines[0]).toBe('comp.os.minix · 25 Aug 1991')
  })

  it('says a panel as one plain line, with the speaker and the screen', () => {
    const car = getComic('it-is-in-the-car')
    expect(car && panelText(car.panels[0])).toBe('Dot: Nice screen you have in here.')
    const hobby = getComic('a-hobby-in-helsinki')
    expect(hobby && panelText(hobby.panels[3])).toMatch(/^Pip: Today that hobby runs/)
    expect(hobby && panelText(hobby.panels[1])).toMatch(/about it\. On the screen: comp\.os\.minix · 25 Aug 1991 "just a hobby/)
  })
})

describe('comics and levels', () => {
  it('every knowledge break of a level is a comic, and every comic belongs to exactly one level', () => {
    const used = LEVELS.flatMap((level) => (level.knowledgeBreak ? [level.knowledgeBreak] : []))
    for (const id of used) expect(getComic(id), id).toBeDefined()
    expect([...used].sort()).toEqual(COMICS.map((c) => c.id).sort())
  })

  it('the first two are in What is Linux? and Distro Families', () => {
    expect(LEVELS.find((l) => l.id === 'w1-l1-what-is-linux')?.knowledgeBreak).toBe('a-hobby-in-helsinki')
    expect(LEVELS.find((l) => l.id === 'w1-l2-distro-families')?.knowledgeBreak).toBe('it-is-in-the-car')
  })
})
