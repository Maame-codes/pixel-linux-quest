import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getLevelsByWorld } from '../content/levels'
import type { Level, Objective } from '../content/types'
import { LevelPage } from '../pages/LevelPage'
import { SITE_URL } from '../site'
import { ProgressProvider } from './ProgressContext'
import { worldCardData } from './worldCard'
import { WorldCompleteCard } from './WorldCompleteCard'
import { QUIZ_LEVEL } from '../test/quizLevel'

// A quiz level with a comic, for tests only (no real level is one any more).
vi.mock('../content/levels', async (original) => (await import('../test/quizLevel')).withQuizLevels(await original()))

const made = worldCardData(3, new Date(2026, 11, 8))
if (!made) throw new Error('expected World 3 to have a card')
const data = made

const fillText = vi.fn()
const originalGetContext = HTMLCanvasElement.prototype.getContext
const originalToBlob = HTMLCanvasElement.prototype.toBlob

beforeEach(() => {
  localStorage.clear()
  fillText.mockReset()
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect() {},
    fillText,
    measureText: (t: string) => ({ width: t.length * 10 }),
    imageSmoothingEnabled: true,
  })) as unknown as HTMLCanvasElement['getContext']
})
afterEach(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext
  HTMLCanvasElement.prototype.toBlob = originalToBlob
  vi.restoreAllMocks()
})

/** The card links to another page, so it needs a router around it. */
function renderCard(announce = true) {
  return render(
    <MemoryRouter>
      <WorldCompleteCard data={data} announce={announce} />
    </MemoryRouter>,
  )
}

describe('WorldCompleteCard', () => {
  it('links to the try it on a real computer page of its world', () => {
    renderCard()
    expect(screen.getByRole('link', { name: 'Try it on a real computer' })).toHaveAttribute('href', '/try/3')
  })

  it('draws the card on a canvas described for screen readers, and moves focus to it', () => {
    renderCard()
    const img = screen.getByRole('img', { name: /World complete card: World 3, File Forest/ })
    expect(img.tagName).toBe('CANVAS')
    expect(img).toHaveAttribute('width', '1200')
    expect(img).toHaveAttribute('height', '630')
    expect(fillText).toHaveBeenCalledWith('WORLD COMPLETE', expect.any(Number), expect.any(Number))
    expect(fillText).toHaveBeenCalledWith('FILE FOREST', expect.any(Number), expect.any(Number))
    expect(screen.getByRole('heading', { name: 'World complete: File Forest' })).toHaveFocus()
  })

  it('Share copies the brag text with the world name', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderCard()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    })
    expect(writeText).toHaveBeenCalledWith(
      `I just finished File Forest in Pixel Linux Quest! Can you beat it? ${SITE_URL}`,
    )
    expect(screen.getByText('Copied!')).toBeInTheDocument()
  })

  it('Save image downloads the card as a PNG named after the world', async () => {
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback, type?: string) {
      cb(new Blob(['png'], { type }))
    }
    const createObjectURL = vi.fn(() => 'blob:card')
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true })
    const clicked: { href: string; download: string }[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ href: this.href, download: this.download })
    })

    renderCard()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save image' }))
    })
    expect(createObjectURL).toHaveBeenCalledWith(expect.objectContaining({ type: 'image/png' }))
    expect(clicked).toEqual([{ href: 'blob:card', download: 'pixel-linux-quest-world-3-file-forest.png' }])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('has an optional name: drawn on the card, kept in this browser, never in the share text', async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    renderCard()
    // Everything works with no name.
    expect(screen.getByRole('button', { name: 'Save image' })).toBeEnabled()
    expect(fillText).not.toHaveBeenCalledWith('CLEARED BY', expect.any(Number), expect.any(Number))

    const input = screen.getByLabelText('Your name on the card (optional)')
    expect(input).toHaveAttribute('maxlength', '40')
    expect(input).toHaveAccessibleDescription('Your name is kept only in this browser. It is not sent anywhere.')
    fireEvent.change(input, { target: { value: 'Ada Lovelace' } })

    expect(fillText).toHaveBeenCalledWith('Ada Lovelace', expect.any(Number), expect.any(Number), expect.any(Number))
    expect(screen.getByRole('img', { name: /Cleared by Ada Lovelace\./ })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('plq.certificate') ?? '{}')).toEqual({ version: 1, name: 'Ada Lovelace' })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    })
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(writeText.mock.calls)).not.toContain('Ada')
    expect(fetchSpy).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('starts with the name typed earlier, and cuts a long one at 40 characters', () => {
    localStorage.setItem('plq.certificate', JSON.stringify({ version: 1, name: 'Grace' }))
    renderCard()
    const input = screen.getByLabelText('Your name on the card (optional)')
    expect(input).toHaveValue('Grace')
    fireEvent.change(input, { target: { value: 'x'.repeat(60) } })
    expect(input).toHaveValue('x'.repeat(40))
    fireEvent.change(input, { target: { value: '' } })
    expect(localStorage.getItem('plq.certificate')).toBeNull()
  })

  it('is a fun card: the words "certificate" and "certified" are nowhere on it', () => {
    const { container } = renderCard()
    fireEvent.change(screen.getByLabelText('Your name on the card (optional)'), { target: { value: 'Ada' } })
    expect(container.textContent).not.toMatch(/certif/i)
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toMatch(/certif/i)
    for (const call of fillText.mock.calls) expect(String(call[0])).not.toMatch(/certif/i)
  })

  it('leaves focus alone on its own page', () => {
    renderCard(false)
    expect(screen.getByRole('heading', { name: 'World complete: File Forest' })).not.toHaveFocus()
  })

  it('says so when the image cannot be made', async () => {
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
      cb(null)
    }
    renderCard()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save image' }))
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save the image')
  })
})

describe('on the level page', () => {
  const world1 = getLevelsByWorld(1)

  function playQuiz(level: Level, done: string[]) {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({
        version: 1,
        completed: Object.fromEntries(done.map((id) => [id, true])),
        introSeen: true,
        secrets: {},
        bonusXp: 0,
      }),
    )
    render(
      <MemoryRouter initialEntries={[`/level/${level.id}`]}>
        <ProgressProvider>
          <Routes>
            <Route path="/level/:id" element={<LevelPage />} />
          </Routes>
        </ProgressProvider>
      </MemoryRouter>,
    )
    while (!screen.queryByRole('button', { name: 'Take the quiz' })) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Take the quiz' }))
    // The level's knowledge break, where it has one, sits between the lesson and the quiz.
    const afterBreak = screen.queryByRole('button', { name: 'Back to the lesson' })
    if (afterBreak) fireEvent.click(afterBreak)
    if (level.test.kind !== 'quiz') throw new Error('expected a quiz')
    const questions = level.test.questions
    questions.forEach((q, i) => {
      fireEvent.click(screen.getByText(q.options[q.correct]))
      fireEvent.click(screen.getByRole('button', { name: i === questions.length - 1 ? 'See results' : 'Next' }))
    })
  }

  /** Play a level made of tasks from its first page to its last step, with the content's own answers. */
  function playTasks(level: Level, done: string[]) {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({
        version: 1,
        completed: Object.fromEntries(done.map((id) => [id, true])),
        introSeen: true,
        secrets: {},
        bonusXp: 0,
      }),
    )
    render(
      <MemoryRouter initialEntries={[`/level/${level.id}`]}>
        <ProgressProvider>
          <Routes>
            <Route path="/level/:id" element={<LevelPage />} />
          </Routes>
        </ProgressProvider>
      </MemoryRouter>,
    )
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
    const doSteps = (steps: Objective[]) => {
      for (const step of steps) {
        if (step.ask) {
          const card = within(screen.getByTestId('ask-card'))
          fireEvent.click(card.getAllByRole('radio')[step.ask.correct])
          fireEvent.click(card.getByRole('button', { name: 'Check answer' }))
        } else {
          const box = screen.getByRole('textbox')
          fireEvent.change(box, { target: { value: step.answer } })
          fireEvent.keyDown(box, { key: 'Enter' })
        }
      }
    }
    for (const [i, task] of (level.tasks ?? []).entries()) {
      while (!screen.queryByRole('button', { name: 'Start practice' })) click('Next')
      click('Start practice')
      doSteps(task.practice.objectives)
      click('Next')
      if (level.knowledgeBreak && level.breakAfterTask === i + 1) click('Back to the lesson')
    }
    if (level.test.kind !== 'challenge') throw new Error('expected a final challenge')
    doSteps(level.test.objectives)
  }

  it('shows the card when the last level of a world is cleared', () => {
    const last = world1[world1.length - 1]
    if (!last.tasks) throw new Error('expected the last level of World 1 to be made of tasks')
    playTasks(last, world1.slice(0, -1).map((l) => l.id))
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /World complete card: World 1, Penguin Island/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument()
  })

  it('does not show it for a level made of tasks that is not the last of its world', () => {
    playTasks(world1[0], [])
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /World complete card/ })).not.toBeInTheDocument()
  })

  it('does not show it for a quiz level that is not the last of its world', () => {
    playQuiz(QUIZ_LEVEL, [])
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /World complete card/ })).not.toBeInTheDocument()
  })
})
