import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { reloadSettings, setSetting } from '../arcade/settings'
import { FROM_LEVEL } from '../game/breakEntry'
import { ProgressProvider } from '../game/ProgressContext'
import { rememberPage } from '../game/returnTo'
import { BreakRoomPage } from './BreakRoomPage'

function renderRoom(fromLevel = false) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/break', state: fromLevel ? FROM_LEVEL : undefined }]}>
      <ProgressProvider>
        <Routes>
          <Route path="/break" element={<BreakRoomPage />} />
          <Route path="/badges" element={<p>badges page</p>} />
          <Route path="/level/:id" element={<p>level page</p>} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

const minutes = (m: number) =>
  act(() => {
    vi.advanceTimersByTime(m * 60 * 1000)
  })

const timerBar = () => screen.getByRole('group', { name: 'Break timer' })
const clock = () => screen.getByRole('timer')

describe('BreakRoomPage', () => {
  beforeEach(() => {
    localStorage.clear()
    reloadSettings()
  })
  afterEach(() => vi.useRealTimers())

  it('shows each game as an arcade cabinet with its high score and a Play button, and Pip dozing', () => {
    renderRoom()
    expect(screen.getByRole('heading', { name: 'Break room' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Play (Packet Snake|Bug Smash|Bit Breaker|Pip's Fishing)$/ })).toHaveLength(4)
    for (const name of ['Packet Snake', 'Bug Smash', 'Bit Breaker', "Pip's Fishing"]) {
      const game = screen.getByRole('heading', { name }).closest('li') as HTMLElement
      expect(game.querySelector('svg[data-icon="cab"]')).not.toBeNull()
      expect(within(game).getByText(/High score 0/)).toBeInTheDocument()
    }
    expect(screen.getByRole('img', { name: 'Pip is dozing in the corner' })).toBeInTheDocument()
    // Back to my quest is always there.
    expect(screen.getByRole('button', { name: 'Back to my quest' })).toBeInTheDocument()
  })

  it('opened from the map, title or nav: no timer, and Set a timer uses the break length', () => {
    setSetting('breakMinutes', 10)
    renderRoom()
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(within(timerBar()).queryByRole('button', { name: 'No timer' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Set a timer' }))
    expect(clock()).toHaveTextContent('10:00')
  })

  it('opened from a level: the break starts with the break length from settings', () => {
    setSetting('breakMinutes', 3)
    renderRoom(true)
    expect(clock()).toHaveTextContent('3:00')
  })

  it('- and + change the timer a minute at a time, between 1 and 60 minutes', () => {
    renderRoom(true)
    const bar = timerBar()
    fireEvent.click(within(bar).getByRole('button', { name: 'One minute more' }))
    expect(clock()).toHaveTextContent('6:00')
    for (let i = 0; i < 10; i++) fireEvent.click(within(bar).getByRole('button', { name: 'One minute less' }))
    expect(clock()).toHaveTextContent('1:00')
    expect(within(bar).getByRole('button', { name: 'One minute less' })).toBeDisabled()
    fireEvent.click(within(bar).getByRole('button', { name: '15 minutes' }))
    for (let i = 0; i < 50; i++) fireEvent.click(within(bar).getByRole('button', { name: 'One minute more' }))
    expect(clock()).toHaveTextContent('60:00')
    expect(within(bar).getByRole('button', { name: 'One minute more' })).toBeDisabled()
  })

  it('quick choices set the timer, and No timer removes it', () => {
    renderRoom(true)
    const bar = timerBar()
    fireEvent.click(within(bar).getByRole('button', { name: '10 minutes' }))
    expect(clock()).toHaveTextContent('10:00')
    fireEvent.click(within(bar).getByRole('button', { name: '5 minutes' }))
    expect(clock()).toHaveTextContent('5:00')
    fireEvent.click(within(bar).getByRole('button', { name: 'No timer' }))
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Set a timer' })).toBeInTheDocument()
  })

  it('with no timer, time never runs out', () => {
    vi.useFakeTimers()
    renderRoom()
    minutes(90)
    expect(screen.queryByText('Ready to jump back in?')).not.toBeInTheDocument()
  })

  it('when time is up: Back to my quest, +5, +10, +15 and No timer, as often as the player likes', () => {
    vi.useFakeTimers()
    renderRoom(true)
    minutes(5)
    expect(screen.getByText('Ready to jump back in?')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stay a bit longer' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Back to my quest' }).length).toBeGreaterThan(0)

    for (const m of [5, 10, 15, 5]) {
      fireEvent.click(screen.getByRole('button', { name: `${m} more minutes` }))
      expect(screen.queryByText('Ready to jump back in?')).not.toBeInTheDocument()
      expect(clock()).toHaveTextContent(`${m}:00`)
      minutes(m)
      expect(screen.getByText('Ready to jump back in?')).toBeInTheDocument()
    }

    const prompt = screen.getByText('Ready to jump back in?').closest('[role="status"]') as HTMLElement
    fireEvent.click(within(prompt).getByRole('button', { name: 'No timer' }))
    expect(screen.queryByText('Ready to jump back in?')).not.toBeInTheDocument()
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  })

  it('the clock only counts while the tab is visible', () => {
    vi.useFakeTimers()
    renderRoom(true)
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    minutes(3)
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
    expect(clock()).toHaveTextContent('5:00')
  })

  it('timer choices are not saved: settings stay as they were', () => {
    renderRoom(true)
    fireEvent.click(within(timerBar()).getByRole('button', { name: '15 minutes' }))
    fireEvent.click(within(timerBar()).getByRole('button', { name: 'No timer' }))
    expect(localStorage.getItem('plq.settings')).toBeNull()
    expect(Object.keys(localStorage).filter((k) => k.startsWith('plq.') && k !== 'plq.progress')).toEqual([])
  })

  it('Back to my quest returns to the page the learner came from', () => {
    rememberPage('/badges')
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Back to my quest' }))
    expect(screen.getByText('badges page')).toBeInTheDocument()
  })

  it('Back to my quest goes to the next level when there is nowhere to return to', () => {
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Back to my quest' }))
    expect(screen.getByText('level page')).toBeInTheDocument()
  })
})

describe('ways into the Break Room', () => {
  beforeEach(() => {
    localStorage.clear()
    reloadSettings()
  })

  function renderApp(path: string) {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )
  }

  it('the Break room link in a level starts a timed break', () => {
    renderApp('/level/w1-l1-what-is-linux')
    fireEvent.click(screen.getByRole('link', { name: 'Break room' }))
    expect(screen.getByRole('timer')).toHaveTextContent('5:00')
  })

  it('the Break room link in the site header opens it with no timer', () => {
    renderApp('/map')
    fireEvent.click(screen.getByRole('link', { name: 'Break room' }))
    expect(screen.getByRole('heading', { name: 'Break room' })).toBeInTheDocument()
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  })
})
