import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { reloadSettings } from '../arcade/settings'
import { DAILY_COMMANDS } from '../content/dailyPuzzles'
import { dailyTask } from '../game/daily'
import { ProgressProvider } from '../game/ProgressContext'
import { DailyPage } from './DailyPage'
import { MapPage } from './MapPage'
import { TitlePage } from './TitlePage'

const TODAY = '2026-12-08'
const task = dailyTask(TODAY)

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <Routes>
          <Route path="/" element={<TitlePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/daily" element={<DailyPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

function type(command: string) {
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: command } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

const saved = () => JSON.parse(localStorage.getItem('plq.daily') ?? 'null') as unknown

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
  vi.useFakeTimers({ toFake: ['Date'] })
  // Late evening in UTC: still 8 December.
  vi.setSystemTime(new Date(`${TODAY}T22:30:00Z`))
})
afterEach(() => vi.useRealTimers())

describe('Daily Terminal', () => {
  it("shows today's UTC puzzle with its commands, Pip's hint and, after 3 tries, Show me", () => {
    renderAt('/daily')
    expect(screen.getByRole('heading', { name: 'Daily Terminal' })).toBeInTheDocument()
    expect(screen.getByText('8 DEC 2026 UTC')).toBeInTheDocument()
    expect(screen.getByText(task.label)).toBeInTheDocument()
    expect(screen.getByText(task.hint)).toBeInTheDocument()
    expect(screen.getByText('Streak: 0 days')).toBeInTheDocument()
    expect(screen.getByText(/to start a streak/)).toBeInTheDocument()
    // The COMMANDS card lists the World 2 commands (and the ones that always work).
    const card = screen.getByRole('heading', { name: 'Commands' }).parentElement?.parentElement as HTMLElement
    const listed = within(card).getAllByRole('listitem').map((li) => li.querySelector('code')?.textContent?.split(' ')[0])
    for (const name of DAILY_COMMANDS) expect(listed).toContain(name)
    for (const later of ['rm', 'cp', 'chmod', 'find']) expect(listed).not.toContain(later)
    expect(screen.queryByRole('button', { name: 'Review lesson' })).not.toBeInTheDocument()
    // No XP chip in the quest card: the daily puzzle gives a streak, not XP.
    expect(screen.queryByText(/^\+\d+ XP$/)).not.toBeInTheDocument()

    expect(screen.queryByRole('button', { name: 'Show me' })).not.toBeInTheDocument()
    for (let i = 0; i < 3; i++) type('help')
    fireEvent.click(screen.getByRole('button', { name: 'Show me' }))
    expect(screen.getByText(task.answer, { selector: 'code' })).toBeInTheDocument()
  })

  it('solving starts a streak of 1 and says to come back tomorrow', () => {
    renderAt('/daily')
    type(task.answer)
    expect(screen.getByText('Solved! Streak: 1 day')).toBeInTheDocument()
    expect(screen.getByText('Come back tomorrow for a new puzzle.')).toBeInTheDocument()
    expect(saved()).toEqual({ lastSolved: TODAY, streak: 1 })
  })

  it('solving the day after the last solve adds one to the streak', () => {
    localStorage.setItem('plq.daily', JSON.stringify({ lastSolved: '2026-12-07', streak: 2 }))
    renderAt('/daily')
    expect(screen.getByText('Streak: 2 days')).toBeInTheDocument()
    expect(screen.getByText(/keep it going/)).toBeInTheDocument()
    type(task.answer)
    expect(screen.getByText('Solved! Streak: 3 days')).toBeInTheDocument()
    expect(saved()).toEqual({ lastSolved: TODAY, streak: 3 })
  })

  it('after a missed day the streak is back to zero, kindly, and starts again at 1', () => {
    localStorage.setItem('plq.daily', JSON.stringify({ lastSolved: '2026-12-05', streak: 5 }))
    renderAt('/daily')
    expect(screen.getByText('Streak: 0 days')).toBeInTheDocument()
    expect(screen.getByText(/reset after a missed day/)).toBeInTheDocument()
    type(task.answer)
    expect(screen.getByText('Solved! Streak: 1 day')).toBeInTheDocument()
  })

  it('already solved today: shows the streak and come back tomorrow straight away, and a replay changes nothing', () => {
    localStorage.setItem('plq.daily', JSON.stringify({ lastSolved: TODAY, streak: 4 }))
    renderAt('/daily')
    expect(screen.getByText('Solved! Streak: 4 days')).toBeInTheDocument()
    expect(screen.getByText('Come back tomorrow for a new puzzle.')).toBeInTheDocument()
    type(task.answer)
    expect(saved()).toEqual({ lastSolved: TODAY, streak: 4 })
  })

  it('once solved, shows a share card with the date, the result and the streak, and no spoilers', () => {
    localStorage.setItem('plq.daily', JSON.stringify({ lastSolved: '2026-12-07', streak: 2 }))
    renderAt('/daily')
    expect(screen.queryByRole('heading', { name: 'Your result' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument()
    type(task.answer)

    const card = screen.getByRole('region', { name: 'Your result' })
    expect(within(card).getByText('8 DEC 2026')).toBeInTheDocument()
    expect(within(card).getByText('Solved')).toBeInTheDocument()
    expect(within(card).getByText('3 days')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Share' })).toBeInTheDocument()
    expect(card.textContent).not.toContain(task.answer)
    expect(card.textContent).not.toContain(task.label)
  })

  it('Share copies the result text, without the puzzle or its answer', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    localStorage.setItem('plq.daily', JSON.stringify({ lastSolved: TODAY, streak: 4 }))
    renderAt('/daily')
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(await screen.findByText('Copied!')).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(
      'Pixel Linux Quest, Daily Terminal\n8 DEC 2026: solved!\nStreak: 4 days\nCan you solve it too? https://pixel-linux-quest.vercel.app/daily',
    )
  })

  it('the title page has a Daily Terminal button', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Daily Terminal' })).toHaveAttribute('href', '/daily')
  })

  it('the Practice menu has a Daily Terminal link', () => {
    renderAt('/map')
    fireEvent.click(screen.getByRole('button', { name: /^Practice/ }))
    expect(screen.getByRole('link', { name: 'Daily Terminal' })).toHaveAttribute('href', '/daily')
  })
})
