import { describe, expect, it } from 'vitest'

import { REPO_URL } from '../site'
import { formatCheckedDate, isCheckedDate, lastCheckedLine, reportMistakeUrl, whereOfLevel } from './lessonCheck'

const level = { world: 2, level: 4, title: 'Dig a Folder' }

describe('formatCheckedDate', () => {
  it('writes the day, the month in words and the year', () => {
    expect(formatCheckedDate('2026-12-10')).toBe('10 December 2026')
    expect(formatCheckedDate('2027-01-05')).toBe('5 January 2027')
    expect(formatCheckedDate('2028-02-29')).toBe('29 February 2028')
  })

  it('gives null for text that is not a YYYY-MM-DD date', () => {
    for (const text of ['', '10 December 2026', '2026-12-1', '2026-13-01', '2026-02-30', '2026-12-10T00:00:00Z'])
      expect(formatCheckedDate(text)).toBeNull()
  })
})

describe('isCheckedDate', () => {
  const now = new Date('2026-12-10T08:00:00.000Z')

  it('accepts today and earlier days', () => {
    expect(isCheckedDate('2026-12-10', now)).toBe(true)
    expect(isCheckedDate('2026-11-20', now)).toBe(true)
  })

  it('refuses a day that has not come yet', () => {
    expect(isCheckedDate('2026-12-11', now)).toBe(false)
    expect(isCheckedDate('2027-01-01', now)).toBe(false)
  })

  it('refuses anything that is not a real day', () => {
    expect(isCheckedDate('2026-02-30', now)).toBe(false)
    expect(isCheckedDate('yesterday', now)).toBe(false)
  })
})

describe('lastCheckedLine', () => {
  it('is the sentence with the date', () => {
    expect(lastCheckedLine({ lastChecked: '2026-12-10' })).toBe('Last checked on a real Linux system: 10 December 2026')
  })

  it('is null without a date, so nothing is shown', () => {
    expect(lastCheckedLine({})).toBeNull()
    expect(lastCheckedLine({ lastChecked: 'soon' })).toBeNull()
  })
})

describe('reportMistakeUrl', () => {
  it('names the level the way the form asks', () => {
    expect(whereOfLevel(level)).toBe('World 2, Level 4: Dig a Folder')
  })

  it('opens the lesson correction form of the repo with the level filled in', () => {
    const url = new URL(reportMistakeUrl(level))
    expect(`${url.origin}${url.pathname}`).toBe(`${REPO_URL}/issues/new`)
    expect(url.searchParams.get('template')).toBe('lesson_correction.yml')
    expect(url.searchParams.get('where')).toBe('World 2, Level 4: Dig a Folder')
  })

  it('encodes characters that would break the link', () => {
    const odd = { world: 3, level: 6, title: 'What Went Wrong? #1 & more' }
    const text = reportMistakeUrl(odd)
    expect(text).not.toMatch(/[ #]/)
    expect(text.split('&')).toHaveLength(2)
    expect(new URL(text).searchParams.get('where')).toBe('World 3, Level 6: What Went Wrong? #1 & more')
  })
})
