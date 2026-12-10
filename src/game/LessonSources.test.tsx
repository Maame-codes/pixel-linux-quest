import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { LessonPages } from './LessonPages'
import { LessonSources } from './LessonSources'

const SOURCES = [
  { title: 'ls(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/ls.1.html' },
  { title: 'Filename expansion, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html' },
]

function lesson(sources?: typeof SOURCES) {
  render(
    <MemoryRouter>
      <LessonPages pages={['Page one.', 'Page two.']} sources={sources} finishLabel="Start quest" onFinish={() => {}} />
    </MemoryRouter>,
  )
}

describe('LessonSources', () => {
  it('lists every source as a link that opens in a new tab and says so', () => {
    render(<LessonSources sources={SOURCES} />)
    expect(screen.getByRole('heading', { name: 'Read more' })).toBeTruthy()
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(2)
    links.forEach((link, i) => {
      expect(link.getAttribute('href')).toBe(SOURCES[i].url)
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noopener noreferrer')
      expect(link.textContent).toBe(`${SOURCES[i].title} (opens in a new tab)`)
    })
  })

  it('draws nothing for an empty list', () => {
    const { container } = render(<LessonSources sources={[]} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('Read more in a lesson', () => {
  it('shows on the last page only', () => {
    lesson(SOURCES)
    expect(screen.queryByRole('heading', { name: 'Read more' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Read more' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /opens in a new tab/ })).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.queryByRole('heading', { name: 'Read more' })).toBeNull()
  })

  it('shows nothing for a level without sources', () => {
    lesson()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.queryByRole('heading', { name: 'Read more' })).toBeNull()
    expect(screen.queryByRole('link', { name: /opens in a new tab/ })).toBeNull()
  })

  it('shows nothing for an empty list', () => {
    lesson([])
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.queryByRole('heading', { name: 'Read more' })).toBeNull()
  })
})
