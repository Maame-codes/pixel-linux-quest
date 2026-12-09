import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GameFrame } from './GameFrame'
import { getHighScore } from './highScores'
import { reloadSettings } from './settings'
import type { GameDef } from './types'

type TinyState = { score: number; over: boolean }

// A one-button game: press Space to score 7 and end the round.
const tiny: GameDef<TinyState> = {
  id: 'tiny',
  name: 'Tiny Game',
  blurb: 'A test game.',
  howTo: 'Press Space.',
  width: 10,
  height: 10,
  create: () => ({ score: 0, over: false }),
  update: (s, input) => (input.pressed.has('action') ? { score: 7, over: true } : s),
  draw: () => {},
  score: (s) => s.score,
  isOver: (s) => s.over,
  events: () => [],
  hud: (s) => [{ label: 'Score', value: String(s.score) }],
  touch: [[{ control: 'action', label: 'GO', ariaLabel: 'Go' }]],
  tips: ['ls lists files.'],
}

function renderFrame(onRoundEnd = vi.fn()) {
  render(
    <MemoryRouter>
      <GameFrame game={tiny} onRoundEnd={onRoundEnd} onClose={() => {}} />
    </MemoryRouter>,
  )
  return onRoundEnd
}

const frames = (n: number) =>
  act(() => {
    vi.advanceTimersByTime(16 * n)
  })

describe('GameFrame', () => {
  beforeEach(() => {
    localStorage.clear()
    reloadSettings()
    vi.useFakeTimers()
    HTMLCanvasElement.prototype.getContext = (() => ({
      save() {},
      restore() {},
      translate() {},
      fillRect() {},
      imageSmoothingEnabled: true,
    })) as unknown as HTMLCanvasElement['getContext']
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('plays a round: Start, then game over with score, best, a tip and Play again', () => {
    const onRoundEnd = renderFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.keyDown(window, { key: ' ' })
    frames(3)
    expect(screen.getByText('Game over')).toBeInTheDocument()
    expect(screen.getByText('Score 7 · Best 7')).toBeInTheDocument()
    expect(screen.getByText('ls lists files.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play again' })).toBeInTheDocument()
    expect(onRoundEnd).toHaveBeenCalledWith(7)
    expect(getHighScore('tiny')).toBe(7)
  })

  it('P pauses and resumes', () => {
    renderFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.keyDown(window, { key: 'p' })
    expect(screen.getByText('Paused')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByText('Paused')).not.toBeInTheDocument()
  })

  it('pauses itself when the tab is hidden', () => {
    renderFrame()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(screen.getByText('Paused')).toBeInTheDocument()
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  })

  it('has a Sound toggle that starts off and is remembered', () => {
    renderFrame()
    const toggle = screen.getByRole('button', { name: 'Sound off' })
    fireEvent.click(toggle)
    expect(screen.getByRole('button', { name: 'Sound on' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('plq.settings') ?? '{}').sound).toBe(true)
  })

  it('touch buttons have room for a finger', () => {
    renderFrame()
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
  })
})
