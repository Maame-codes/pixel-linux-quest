import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getLevelsByWorld } from '../content/levels'
import type { Level } from '../content/types'
import { LevelPage } from '../pages/LevelPage'
import { SITE_URL } from '../site'
import { ProgressProvider } from './ProgressContext'
import { worldCardData } from './worldCard'
import { WorldCompleteCard } from './WorldCompleteCard'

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
function renderCard() {
  return render(
    <MemoryRouter>
      <WorldCompleteCard data={data} />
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
    if (level.test.kind !== 'quiz') throw new Error('expected a quiz')
    const questions = level.test.questions
    questions.forEach((q, i) => {
      fireEvent.click(screen.getByText(q.options[q.correct]))
      fireEvent.click(screen.getByRole('button', { name: i === questions.length - 1 ? 'See results' : 'Next' }))
    })
  }

  it('shows the card when the last level of a world is cleared', () => {
    const last = world1[world1.length - 1]
    playQuiz(last, world1.slice(0, -1).map((l) => l.id))
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /World complete card: World 1, Penguin Island/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument()
  })

  it('does not show it for any other level', () => {
    playQuiz(world1[0], [])
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /World complete card/ })).not.toBeInTheDocument()
  })
})
