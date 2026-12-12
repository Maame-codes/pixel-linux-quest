import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { reloadSettings } from '../arcade/settings'
import { clearAllLevelPlaces } from '../game/levelPlace'
import { NOT_LISTED } from '../seo/sitemap'
import { PLAIN_LEVEL } from '../test/plainLevel'
import { QUIZ_LEVEL } from '../test/quizLevel'

// A quiz level with a comic, for tests only (no real level is one any more).
vi.mock('../content/levels', async (original) => (await import('../test/quizLevel')).withQuizLevels(await original()))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const group = (name: string) => within(screen.getByRole('region', { name }))
const settings = () => JSON.parse(localStorage.getItem('plq.settings') ?? '{}')

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
  clearAllLevelPlaces()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the settings page', () => {
  it('has four groups, each with a short line', () => {
    renderAt('/settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(titles).toEqual(['Breaks', 'Sound and timers', 'Reading and motion', 'Your progress'])
    expect(group('Breaks').getByText('When Pip suggests a break, and how long a break lasts.')).toBeInTheDocument()
    expect(group('Sound and timers').getByText('Beeps and tunes, and the countdown on boss levels.')).toBeInTheDocument()
    expect(group('Reading and motion').getByText('Bigger text, and less movement on the screen.')).toBeInTheDocument()
    expect(group('Your progress').getByText(/Move your progress to another device with a save code/)).toBeInTheDocument()
  })

  it('has every control the pop-up panel had, each in its group', () => {
    renderAt('/settings')
    const breaks = group('Breaks')
    const reminder = within(breaks.getByRole('group', { name: 'Break reminder every' }))
    expect(reminder.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      '15 minutes',
      '20 minutes',
      '30 minutes',
      '45 minutes',
      'Off',
    ])
    const length = within(breaks.getByRole('group', { name: 'Break length' }))
    expect(length.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['3 minutes', '5 minutes', '10 minutes'])

    const sound = group('Sound and timers')
    expect(sound.getByRole('switch', { name: /^Sound/ })).toHaveAttribute('aria-checked', 'false')
    expect(sound.getByRole('switch', { name: /^Boss level timer/ })).toHaveAttribute('aria-checked', 'true')

    const reading = group('Reading and motion')
    const size = within(reading.getByRole('group', { name: 'Text size' }))
    expect(size.getAllByRole('button').map((b) => b.textContent)).toEqual(['Normal', 'Large', 'Extra large'])
    expect(reading.getByRole('switch', { name: /^Reduce motion/ })).toHaveAttribute('aria-checked', 'false')

    const progress = group('Your progress')
    expect(progress.getByRole('button', { name: 'Export save code' })).toBeInTheDocument()
    expect(progress.getByRole('button', { name: 'Import save code' })).toBeInTheDocument()
    expect(progress.getByRole('button', { name: 'Clear my saved data' })).toBeInTheDocument()
    // The privacy line and the feedback link are in the footer below, once.
    expect(progress.queryByText(/Your progress is saved only in your browser/)).toBeNull()
    expect(progress.queryByRole('link', { name: /Suggest an idea/ })).toBeNull()
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByText(/Your progress is saved only in your browser\./)).toBeInTheDocument()
    expect(footer.getByRole('link', { name: /Suggest an idea \/ Report a bug/ })).toBeInTheDocument()
  })

  it('applies a change at once and saves it as before', () => {
    renderAt('/settings')
    fireEvent.click(group('Reading and motion').getByRole('button', { name: 'Extra large' }))
    fireEvent.click(group('Reading and motion').getByRole('switch', { name: /^Reduce motion/ }))
    fireEvent.click(group('Sound and timers').getByRole('switch', { name: /^Boss level timer/ }))
    fireEvent.click(within(group('Breaks').getByRole('group', { name: 'Break reminder every' })).getByRole('button', { name: '45 minutes' }))
    expect(settings()).toEqual({
      sound: false,
      nudgeMinutes: 45,
      breakMinutes: 5,
      bossTimer: false,
      textSize: 'xlarge',
      reduceMotion: true,
    })
  })

  it('shows a quiet Saved note beside the group that changed, and announces it', () => {
    vi.useFakeTimers()
    renderAt('/settings')
    expect(screen.queryByText('Saved')).toBeNull()
    fireEvent.click(group('Sound and timers').getByRole('switch', { name: /^Sound/ }))
    // Seen beside the heading of that group only.
    expect(group('Sound and timers').getByText('Saved')).toBeInTheDocument()
    expect(group('Breaks').queryByText('Saved')).toBeNull()
    // Said by the page's status line.
    act(() => vi.advanceTimersByTime(60))
    const status = screen.getByTestId('settings-saved')
    expect(status).toHaveAttribute('role', 'status')
    expect(status).toHaveTextContent('Saved')
    // The note goes away by itself.
    act(() => vi.advanceTimersByTime(3000))
    expect(group('Sound and timers').queryByText('Saved')).toBeNull()
  })

  it('keeps Clear my saved data last, set apart, outlined, and asks before deleting', () => {
    localStorage.setItem('plq.daily', JSON.stringify({ lastSolved: '2026-12-08', streak: 3 }))
    renderAt('/settings')
    const main = document.querySelector('main')!
    const buttons = within(main).getAllByRole('button')
    const clear = screen.getByRole('button', { name: 'Clear my saved data' })
    expect(buttons[buttons.length - 1]).toBe(clear)
    // No yellow button on this page: there is no main action.
    expect(main.querySelector('[class*="primary"]')).toBeNull()

    fireEvent.click(clear)
    expect(localStorage.getItem('plq.daily')).not.toBeNull()
    expect(screen.getByText(/It cannot be undone\./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yes, delete it' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(localStorage.getItem('plq.daily')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Clear my saved data' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))
    expect(localStorage.getItem('plq.daily')).toBeNull()
    expect(screen.getByText('All cleared. You are starting fresh.')).toBeInTheDocument()
  })

  it('asks search engines not to list it, only while it is shown, and is not in the sitemap', () => {
    const { unmount } = renderAt('/settings')
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    unmount()
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
    expect(NOT_LISTED['/settings']).toBeTruthy()
  })

  it('offers the map when it was opened directly', () => {
    renderAt('/settings')
    expect(screen.getByRole('link', { name: 'Go to the map' })).toHaveAttribute('href', '/map')
  })
})

describe('the gear in the header', () => {
  it('is a link to the settings page, and Back returns to the page it was clicked on', () => {
    renderAt('/faq')
    const gear = screen.getByRole('link', { name: 'Settings' })
    expect(gear).toHaveAttribute('href', '/settings')
    fireEvent.click(gear)
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(screen.getByRole('link', { name: 'Back' }))
    expect(screen.getByRole('heading', { level: 1, name: 'FAQ' })).toBeInTheDocument()
  })

  it('from a lesson, comes back to the same level and lesson page', () => {
    renderAt(`/level/${PLAIN_LEVEL.id}`)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/^The lesson, 2 of/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('link', { name: 'Back to the level' }))
    expect(screen.getByText(/^The lesson, 2 of/)).toBeInTheDocument()
  })

  it('from a quiz, comes back to the same question with the answers so far', () => {
    const level = QUIZ_LEVEL
    const id = level.id
    if (level.test.kind !== 'quiz') throw new Error('not a quiz')
    const first = level.test.questions[0]
    renderAt(`/level/${id}`)
    while (screen.queryByRole('button', { name: 'Next' })) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Take the quiz' }))
    // The level's knowledge break, where it has one, sits between the lesson and the quiz.
    const afterBreak = screen.queryByRole('button', { name: 'Back to the lesson' })
    if (afterBreak) fireEvent.click(afterBreak)
    fireEvent.click(screen.getByText(first.options[first.correct]))
    fireEvent.click(screen.getByRole('button', { name: /Next/ }))
    const second = level.test.questions[1].prompt
    expect(screen.getByText(second)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('switch', { name: /^Sound/ }))
    fireEvent.click(screen.getByRole('link', { name: 'Back to the level' }))
    // The second question again, not the lesson and not question 1.
    expect(screen.getByText(second)).toBeInTheDocument()
    expect(screen.queryByText(first.prompt)).toBeNull()
  })

  it('from a terminal challenge that has not been typed in yet, comes back to the challenge', () => {
    renderAt(`/level/${PLAIN_LEVEL.id}`)
    while (screen.queryByRole('button', { name: 'Next' })) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start quest' }))
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('link', { name: 'Back to the level' }))
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })
})
