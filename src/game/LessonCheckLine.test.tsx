import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import form from '../../.github/ISSUE_TEMPLATE/lesson_correction.yml?raw'
import { LEVELS } from '../content/levels'
import type { Level } from '../content/types'
import { LessonCheckLine } from './LessonCheckLine'
import { reportMistakeUrl } from './lessonCheck'

const base: Level = LEVELS[0]

describe('LessonCheckLine', () => {
  it('shows the date of a level that has one', () => {
    render(<LessonCheckLine level={{ ...base, lastChecked: '2026-12-10' }} />)
    expect(screen.getByText('Last checked on a real Linux system: 10 December 2026')).toBeInTheDocument()
  })

  it('shows no date for a level without one', () => {
    render(<LessonCheckLine level={{ ...base, lastChecked: undefined }} />)
    expect(screen.queryByText(/Last checked/)).toBeNull()
  })

  it('always links to the correction form, in a new tab, and says so', () => {
    render(<LessonCheckLine level={{ ...base, lastChecked: undefined }} />)
    const link = screen.getByRole('link', { name: /Report a mistake/ })
    expect(link).toHaveAttribute('href', reportMistakeUrl(base))
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAccessibleName('Report a mistake in this level (opens GitHub in a new tab)')
  })
})

describe('the correction form', () => {
  it('still has the field the link fills in', () => {
    expect(form).toMatch(/^\s*id: where$/m)
    expect(reportMistakeUrl(base)).toContain('template=lesson_correction.yml&where=')
  })
})
