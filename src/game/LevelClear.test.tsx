import { render, screen, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { playTune } from '../arcade/sound'
import { FALL_PIECES, REST_PIECES } from './confetti'
import { LevelClear } from './LevelClear'

vi.mock('../arcade/sound', () => ({ playTune: vi.fn() }))

function show(nextHref: string | null = '/level/next') {
  return render(
    <StrictMode>
      <MemoryRouter>
        <LevelClear xp={50} message="Nice digging!" onReplay={() => {}} nextHref={nextHref} />
      </MemoryRouter>
    </StrictMode>,
  )
}

beforeEach(() => {
  vi.mocked(playTune).mockClear()
})

describe('LevelClear celebration', () => {
  it('draws the confetti as decoration, hidden from screen readers', () => {
    show()
    const confetti = screen.getByTestId('confetti')
    expect(confetti).toHaveAttribute('aria-hidden', 'true')
    expect(confetti.children).toHaveLength(REST_PIECES + FALL_PIECES)
    expect(within(confetti).queryByRole('button')).toBeNull()
  })

  it('draws the same confetti every time (no randomness at render)', () => {
    const first = show()
    const html = screen.getByTestId('confetti').innerHTML
    first.unmount()
    show()
    expect(screen.getByTestId('confetti').innerHTML).toBe(html)
  })

  it('shows Pip cheering, as decoration', () => {
    const { container } = show()
    const pip = container.querySelector('svg[data-mood="cheer"]')
    expect(pip).not.toBeNull()
    expect(pip).toHaveAttribute('aria-hidden', 'true')
  })

  it('keeps the heading and both buttons', () => {
    show()
    expect(screen.getByRole('status')).toHaveTextContent('Level clear! +50 XP')
    expect(screen.getByRole('button', { name: 'Replay' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Next level' })).toBeInTheDocument()
  })

  it('asks for the tune once when the screen appears, not on every render', () => {
    const view = show()
    view.rerender(
      <StrictMode>
        <MemoryRouter>
          <LevelClear xp={50} message="Nice digging!" onReplay={() => {}} nextHref={null} />
        </MemoryRouter>
      </StrictMode>,
    )
    expect(playTune).toHaveBeenCalledTimes(1)
  })
})
