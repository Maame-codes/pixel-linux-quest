import { describe, expect, it } from 'vitest'

import { NOT_AN_EXAM } from '../game/certificate'
import { DRAFT_NOTE, LEGAL_PAGES, PRIVACY, PRIVACY_LINE, TERMS, WRITTEN_ON, type LegalPage } from './legal'

const raw = (glob: Record<string, string>) => Object.values(glob)[0] ?? ''
const oneLine = (text: string) => text.replace(/\s+/g, ' ')

const FOOTER = raw(import.meta.glob<string>('/src/components/SiteFooter.tsx', { query: '?raw', import: 'default', eager: true }))
const SETTINGS = [
  raw(import.meta.glob<string>('/src/pages/SettingsPage.tsx', { query: '?raw', import: 'default', eager: true })),
  raw(import.meta.glob<string>('/src/components/SettingsControls.tsx', { query: '?raw', import: 'default', eager: true })),
].join('\n')
const README = raw(import.meta.glob<string>('/README.md', { query: '?raw', import: 'default', eager: true }))
const SOURCES = import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true })

/** Every sentence a page shows. */
function textOf(page: LegalPage): string {
  return [
    page.title,
    page.line,
    ...page.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.points ?? []), s.after ?? '']),
  ].join('\n')
}

describe('the privacy and terms text', () => {
  it('quotes the privacy line exactly as the footer, the settings page and the README have it', () => {
    expect(oneLine(FOOTER)).toContain(PRIVACY_LINE)
    expect(oneLine(SETTINGS)).toContain(PRIVACY_LINE)
    expect(README).toContain(PRIVACY_LINE)
    expect(textOf(PRIVACY)).toContain(`"${PRIVACY_LINE}"`)
  })

  it('says it is a draft that no lawyer has checked', () => {
    expect(DRAFT_NOTE).toMatch(/draft/)
    expect(DRAFT_NOTE).toMatch(/not been checked by a lawyer/)
  })

  it('names no law, claims no compliance and gives no contact, age limit or place of law', () => {
    for (const page of LEGAL_PAGES) {
      const text = textOf(page)
      expect(text).not.toMatch(/GDPR|COPPA|CCPA|PECR|LGPD|ePrivacy|regulation|\bact\b|\blaw\b|\blaws\b|legal/i)
      expect(text).not.toMatch(/compl(y|ies|iance|iant)/i)
      expect(text).not.toMatch(/governing|jurisdiction|court/i)
      expect(text).not.toMatch(/years old|\bage\b|under 1[368]|children/i)
      expect(text).not.toMatch(/@|mailto|e-?mail/i)
      expect(text).not.toMatch(/last updated/i)
    }
  })

  it('has a real date', () => {
    expect(WRITTEN_ON).toBe('Written on 10 December 2026.')
  })

  it('gives every section an id of its own, a heading and some text', () => {
    for (const page of LEGAL_PAGES) {
      const ids = page.sections.map((s) => s.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const section of page.sections) {
        expect(section.id).toMatch(/^[a-z][a-z-]*$/)
        expect(section.heading.trim()).not.toBe('')
        expect((section.paragraphs?.length ?? 0) + (section.points?.length ?? 0)).toBeGreaterThan(0)
      }
    }
  })

  it('links the two pages to each other', () => {
    expect(PRIVACY.other.to).toBe(TERMS.path)
    expect(TERMS.other.to).toBe(PRIVACY.path)
  })
})

describe('the privacy page against the code', () => {
  // The kinds of saved data the page lists. A new "plq." key in the code
  // fails this test until the page describes it and the key is added here.
  const DESCRIBED: Record<string, RegExp> = {
    'plq.progress': /which levels you cleared and when/,
    'plq.settings': /sound, break reminder, break length, boss level timer, text size and reduce motion/,
    'plq.highScores': /best score in each Break Room game/,
    'plq.weakSpots': /names of commands you made mistakes with, and how many/,
    'plq.review': /Review dates/,
    'plq.daily': /the last day you solved the puzzle and your streak/,
    'plq.certificate': /name you type for your certificate and world cards/,
    'plq.wardrobe': /What Pip is wearing/,
    'plq.supporter': /whether the supporter hat is unlocked/,
    'plq.showMap': /whether the folder map/,
    'plq.tapPieces': /the tap pieces are shown/,
    'plq.sudoTipSeen': /sudo tip/,
    'plq.returnTo': /address of the last page you opened/,
  }

  it('describes every key the code saves under', () => {
    const keys = new Set<string>()
    for (const [file, source] of Object.entries(SOURCES)) {
      if (/\.test\.tsx?$/.test(file)) continue
      for (const match of source.matchAll(/KEY = '(plq\.[A-Za-z]+)'/g)) keys.add(match[1])
    }
    expect(keys.size).toBeGreaterThan(5)
    expect([...keys].sort()).toEqual(Object.keys(DESCRIBED).sort())

    const text = textOf(PRIVACY)
    for (const pattern of Object.values(DESCRIBED)) expect(text).toMatch(pattern)
  })

  it('names the button that deletes the saved data as the settings page does', () => {
    expect(SETTINGS).toMatch(/>\s*Clear my saved data\s*</)
    expect(SETTINGS).toMatch(/>\s*Yes, delete it\s*</)
    const text = textOf(PRIVACY)
    expect(text).toContain('Clear my saved data')
    expect(text).toContain('Yes, delete it')
  })

  it('names the page view counter and the two names the code gives pages', () => {
    const text = textOf(PRIVACY)
    expect(text).toContain('Vercel Web Analytics')
    expect(text).toContain('/[not-found]')
    expect(text).toContain('/embed')
  })
})

describe('the terms page against the code', () => {
  it('says about the certificate what the certificate page says', () => {
    const text = textOf(TERMS)
    for (const sentence of NOT_AN_EXAM.split('. ')) expect(text).toContain(sentence.replace(/^This is/, 'is').replace(/\.$/, ''))
  })

  it('states the licences as the README does', () => {
    const text = textOf(TERMS)
    expect(README).toMatch(/\| The code \| MIT \|/)
    expect(README).toMatch(/\| Lesson text, quizzes, the intro story, Pip's tips and the pixel art \| CC BY-NC 4\.0 \|/)
    expect(README).toMatch(/\| The fonts \| SIL Open Font Licence 1\.1 \|/)
    expect(text).toContain('The code: MIT.')
    expect(text).toContain("Lesson text, quizzes, the intro story, Pip's tips and the pixel art: CC BY-NC 4.0.")
    expect(text).toContain('The fonts: SIL Open Font Licence 1.1.')
  })
})
