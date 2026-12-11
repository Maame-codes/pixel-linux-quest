import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { LessonPages } from '../../game/LessonPages'
import { LEVELS } from './index'

// Lessons do not link to outside reading: everything a learner needs is
// inside the lesson. `sources` on a level is an internal record of where its
// facts were checked, and is never shown.

describe('lessons do not send the learner elsewhere', () => {
  it('no lesson page or recap holds a web address', () => {
    for (const level of LEVELS) {
      for (const text of [...level.lessonPages, ...level.recap]) {
        expect(text, level.id).not.toMatch(/https?:\/\/|www\./i)
      }
    }
  })

  it('the lesson pages of every level show no link to another site and no Read more', () => {
    for (const level of LEVELS) {
      for (let page = 0; page < level.lessonPages.length; page++) {
        const { unmount } = render(
          <MemoryRouter>
            <LessonPages pages={level.lessonPages.slice(page)} finishLabel="Start quest" onFinish={() => {}} />
          </MemoryRouter>,
        )
        expect(screen.queryByRole('heading', { name: 'Read more' }), level.id).toBeNull()
        const outside = screen.queryAllByRole('link').filter((a) => /^https?:/.test(a.getAttribute('href') ?? ''))
        expect(outside, `${level.id}, page ${page + 1}`).toHaveLength(0)
        unmount()
      }
    }
  })

  it('still records sources for the levels that have them', () => {
    expect(LEVELS.some((level) => (level.sources ?? []).length > 0)).toBe(true)
  })
})
