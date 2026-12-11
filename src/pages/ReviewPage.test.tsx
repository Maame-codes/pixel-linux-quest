import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { reloadSettings } from '../arcade/settings'
import { loadReview, type ReviewRecord } from '../game/review'
import { loadWeakSpots } from '../game/weakSpots'

const W1 = ['w1-l1-what-is-linux', 'w1-l2-distro-families', 'w1-l3-how-it-boots']
const NOW = new Date('2026-12-09T12:00:00.000Z')
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 3600_000).toISOString()

/** A version 2 save: World 1 and the first World 2 level, cleared `days` days ago. */
function saveProgress(days: number) {
  const ids = [...W1, 'w2-l1-first-commands']
  localStorage.setItem(
    'plq.progress',
    JSON.stringify({
      version: 2,
      completed: Object.fromEntries(ids.map((id) => [id, true])),
      clearedAt: Object.fromEntries(ids.map((id) => [id, daysAgo(days)])),
      introSeen: true,
      secrets: {},
      bonusXp: 0,
      skippedTo: 0,
    }),
  )
}

function saveReviewRecord(commands: ReviewRecord) {
  localStorage.setItem('plq.review', JSON.stringify({ version: 1, commands }))
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function type(line: string) {
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: line } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

describe('Review due on the world map', () => {
  it('is not shown on the day a command is learned', () => {
    saveProgress(0)
    renderAt('/map')
    expect(screen.queryByText('Review due')).toBeNull()
  })

  it('is shown one day after a command is learned, and names the commands', () => {
    saveProgress(1)
    renderAt('/map')
    expect(screen.getByRole('heading', { name: 'Review due' })).toBeInTheDocument()
    // Distro Families teaches uname, and the first World 2 level cat, echo, ls, pwd and whoami.
    expect(screen.getByText(/6 commands you learned are ready for a quick review: cat, echo, ls and more\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start review' })).toHaveAttribute('href', '/review')
  })

  it('says "One command" for one', () => {
    saveProgress(0)
    saveReviewRecord({ ls: { stage: 1, from: daysAgo(2) } })
    renderAt('/map')
    expect(screen.getByText(/One command you learned is ready for a quick review: ls\./)).toBeInTheDocument()
  })

  it('is not shown to a new player', () => {
    renderAt('/map')
    expect(screen.queryByText('Review due')).toBeNull()
    expect(loadReview()).toEqual({})
  })

  it('is its own card, next to the weak spots card', () => {
    saveProgress(1)
    localStorage.setItem('plq.weakSpots', JSON.stringify({ version: 1, counts: { ls: 3 } }))
    renderAt('/map')
    expect(screen.getByRole('heading', { name: 'Review due' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Practice your weak spots' })).toBeInTheDocument()
  })
})

describe('the review round', () => {
  it('says so when nothing is due, and when the next review comes', () => {
    saveProgress(0)
    renderAt('/review')
    expect(screen.getByText(/Nothing to review right now\. Your next review is ready within a day\./)).toBeInTheDocument()
  })

  it('explains the idea to a player who has learned no command yet', () => {
    renderAt('/review')
    expect(screen.getByText(/Clear a terminal level, and its commands come back here for a quick task after 1, 3 and 7 days\./)).toBeInTheDocument()
  })

  it('gives one task per due command, and moves each cleared command to its next review', () => {
    saveProgress(0)
    saveReviewRecord({
      ls: { stage: 0, from: daysAgo(1) },
      pwd: { stage: 0, from: daysAgo(1) },
      whoami: { stage: 0, from: daysAgo(1) },
    })
    renderAt('/review')
    expect(screen.getByText('Task 1 of 3')).toBeInTheDocument()
    // ls, pwd and whoami, in that order. The first ls task: list the snacks folder.
    type('ls snacks')
    expect(loadReview().ls).toEqual({ stage: 1, from: NOW.toISOString() })
    fireEvent.click(screen.getByRole('button', { name: 'Next task' }))
    type('pwd')
    fireEvent.click(screen.getByRole('button', { name: 'Next task' }))
    type('whoami')
    expect(screen.getByText('Review done!')).toBeInTheDocument()
    expect(loadReview().pwd.stage).toBe(1)
    expect(loadReview().whoami.stage).toBe(1)
  })

  it('a task cleared after Show me comes back after the same wait', () => {
    saveProgress(0)
    saveReviewRecord({ ls: { stage: 1, from: daysAgo(2) } })
    renderAt('/review')
    for (let n = 0; n < 3; n++) type('help')
    fireEvent.click(screen.getByRole('button', { name: 'Show me' }))
    type('ls /etc')
    expect(loadReview().ls).toEqual({ stage: 1, from: NOW.toISOString() })
  })

  it('does not count mistakes as weak spots, or clear any', () => {
    saveProgress(0)
    saveReviewRecord({ ls: { stage: 0, from: daysAgo(1) } })
    localStorage.setItem('plq.weakSpots', JSON.stringify({ version: 1, counts: { ls: 2 } }))
    renderAt('/review')
    type('ls nowhere')
    type('ls snacks')
    expect(loadWeakSpots()).toEqual({ ls: 2 })
  })

  it('gives no XP', () => {
    saveProgress(0)
    saveReviewRecord({ ls: { stage: 0, from: daysAgo(1) } })
    renderAt('/review')
    type('ls snacks')
    const stored = JSON.parse(localStorage.getItem('plq.progress') ?? '{}') as { bonusXp: number }
    expect(stored.bonusXp).toBe(0)
  })

  it('after the round, the map no longer says Review due', () => {
    saveProgress(0)
    saveReviewRecord({ ls: { stage: 0, from: daysAgo(1) } })
    const first = renderAt('/review')
    type('ls snacks')
    first.unmount()
    renderAt('/map')
    expect(screen.queryByText('Review due')).toBeNull()
  })
})
