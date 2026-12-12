import { describe, expect, it } from 'vitest'

import appSource from '../App.tsx?raw'
import { formatDate, groupByDay, isFuture, isNewestFirst, isValidDate, utcDay } from '../game/whatsNew'
import { WHATS_NEW, type WhatsNewEntry } from './whatsNew'

// The day this list was last checked against the history. A fixed day, not
// the clock, so the test gives the same answer every time it runs. Move it
// forward when an entry with a later date is added.
const TODAY = '2026-12-12'

const EM = '—'
const EN = '–'
const DASH = new RegExp(`[${EM}${EN}]`)

/** The route paths of the site, read from the text of App.tsx. */
const ROUTES = [...appSource.matchAll(/<Route path="([^"]+)"/g)].map((match) => match[1]).filter((path) => path !== '*')

/** Does a route like "/try/:world" answer this address? */
function isRoute(to: string): boolean {
  return ROUTES.some((route) => new RegExp(`^${route.replace(/:[A-Za-z]+/g, '[^/]+')}$`).test(to))
}

/** What is wrong with a list, checked against a given "today". Empty when all is well. */
function problems(entries: readonly WhatsNewEntry[], today: string): string[] {
  const found: string[] = []
  for (const entry of entries) {
    if (!isValidDate(entry.date)) found.push(`${entry.title}: ${entry.date} is not a real date`)
    else if (isFuture(entry.date, today)) found.push(`${entry.title}: ${entry.date} is in the future`)
  }
  if (!isNewestFirst(entries)) found.push('the list is not newest first')
  return found
}

describe('the dates of the updates', () => {
  it('formats a day the same way everywhere', () => {
    expect(formatDate('2026-12-09')).toBe('9 December 2026')
    expect(formatDate('2026-01-01')).toBe('1 January 2026')
    expect(formatDate('2028-02-29')).toBe('29 February 2028')
    expect(formatDate('2026-10-20')).toBe('20 October 2026')
  })

  it('leaves alone what is not a real day', () => {
    expect(formatDate('soon')).toBe('soon')
    expect(formatDate('2026-02-30')).toBe('2026-02-30')
  })

  it('knows a real day from a made-up one', () => {
    expect(isValidDate('2026-12-09')).toBe(true)
    expect(isValidDate('2028-02-29')).toBe(true)
    expect(isValidDate('2026-02-29')).toBe(false)
    expect(isValidDate('2026-13-01')).toBe(false)
    expect(isValidDate('2026-00-10')).toBe(false)
    expect(isValidDate('2026-12-32')).toBe(false)
    expect(isValidDate('2026-12-9')).toBe(false)
    expect(isValidDate('9 December 2026')).toBe(false)
    expect(isValidDate('2026-12-09T10:00:00Z')).toBe(false)
  })

  it('takes the UTC day of a moment', () => {
    expect(utcDay(new Date('2026-12-09T23:59:59.000Z'))).toBe('2026-12-09')
    expect(utcDay(new Date('2026-12-10T00:50:00.000+02:00'))).toBe('2026-12-09')
  })

  it('compares a day with today', () => {
    expect(isFuture('2026-12-11', '2026-12-10')).toBe(true)
    expect(isFuture('2026-12-10', '2026-12-10')).toBe(false)
    expect(isFuture('2026-11-30', '2026-12-10')).toBe(false)
    expect(isFuture('2027-01-01', '2026-12-10')).toBe(true)
  })

  it('groups entries under one heading per day, newest day first', () => {
    const entry = (date: string, title: string): WhatsNewEntry => ({ date, title, text: 'Text.' })
    const days = groupByDay([entry('2026-12-09', 'A'), entry('2026-12-09', 'B'), entry('2026-11-18', 'C')])
    expect(days.map((day) => [day.heading, day.entries.map((e) => e.title)])).toEqual([
      ['9 December 2026', ['A', 'B']],
      ['18 November 2026', ['C']],
    ])
    expect(groupByDay([entry('2026-11-18', 'C'), entry('2026-12-09', 'A')]).map((day) => day.date)).toEqual(['2026-12-09', '2026-11-18'])
    expect(groupByDay([])).toEqual([])
  })
})

describe("the what's new list", () => {
  it('the checks find a bad list', () => {
    const entry = (date: string): WhatsNewEntry => ({ date, title: date, text: 'Text.' })
    expect(problems([entry('2026-12-13')], TODAY)).toEqual(['2026-12-13: 2026-12-13 is in the future'])
    expect(problems([entry('2026-02-30')], TODAY)).toEqual(['2026-02-30: 2026-02-30 is not a real date'])
    expect(problems([entry('2026-11-18'), entry('2026-12-09')], TODAY)).toEqual(['the list is not newest first'])
    expect(problems([entry('2026-12-09'), entry('2026-12-09'), entry('2026-11-18')], TODAY)).toEqual([])
  })

  it('has real dates, none in the future, newest first', () => {
    expect(WHATS_NEW.length).toBeGreaterThan(0)
    expect(problems(WHATS_NEW, TODAY)).toEqual([])
  })

  it('has a title and one or two sentences for every entry, with no dashes', () => {
    for (const entry of WHATS_NEW) {
      expect(entry.title.trim(), entry.date).not.toBe('')
      expect(entry.text.trim(), entry.title).not.toBe('')
      expect(entry.text, entry.title).toMatch(/[.?!]$/)
      for (const text of [entry.title, entry.text, entry.toLabel ?? '']) {
        expect(DASH.test(text), text).toBe(false)
        // No pull request numbers and no web addresses on the page.
        expect(text, entry.title).not.toMatch(/#\d|https?:/)
      }
    }
  })

  it('has no two entries with the same title', () => {
    const titles = WHATS_NEW.map((entry) => entry.title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('reads the routes of the site from App.tsx', () => {
    expect(ROUTES).toContain('/whats-new')
    expect(ROUTES).toContain('/try/:world')
    expect(isRoute('/try/1')).toBe(true)
    expect(isRoute('/no-such-page')).toBe(false)
    expect(isRoute('/try/1/more')).toBe(false)
  })

  it('links only to real pages, each link with its words', () => {
    for (const entry of WHATS_NEW) {
      expect(Boolean(entry.to), entry.title).toBe(Boolean(entry.toLabel))
      if (entry.to) expect(isRoute(entry.to), `${entry.title}: ${entry.to}`).toBe(true)
    }
  })
})
