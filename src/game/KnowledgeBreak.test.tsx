import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { COMICS, getComic, panelText } from '../content/comics'
import { LevelPage } from '../pages/LevelPage'
import { KnowledgeBreak } from './KnowledgeBreak'
import { clearAllLevelPlaces } from './levelPlace'
import { loadProgress, readProgress, withBreakSeen, defaultProgress } from './progress'
import { ProgressProvider } from './ProgressContext'
import { makeSaveCode, readSaveCode } from './saveCode'
import { PLAIN_QUIZ_LEVEL, QUIZ_LEVEL } from '../test/quizLevel'

// A quiz level with a comic, for tests only (no real level is one any more).
vi.mock('../content/levels', async (original) => (await import('../test/quizLevel')).withQuizLevels(await original()))

const car = getComic('it-is-in-the-car')!
const hobby = getComic('a-hobby-in-helsinki')!

function show(comic = car, onDone = () => {}) {
  render(
    <KnowledgeBreak comic={comic} levelNumber={2} levelTitle="Distro Families" steps={2} stepsBefore={1} next="the quiz" onDone={onDone} />,
  )
}

describe('the knowledge break page', () => {
  it('has the heading, the level line, four numbered pictures with alt text and the knowledge point', () => {
    show()
    expect(screen.getByRole('heading', { level: 2, name: 'It is in the car' })).toBeInTheDocument()
    expect(screen.getByText('Level 2 · Distro Families · about 1 minute')).toBeInTheDocument()
    const pictures = screen.getAllByRole('img')
    expect(pictures).toHaveLength(4)
    pictures.forEach((img, i) => {
      expect(img).toHaveAttribute('alt', car.panels[i].alt)
      expect(img).toHaveAttribute('width', '528')
      expect(img).toHaveAttribute('height', '304')
      expect(img.getAttribute('src')).toBeTruthy()
    })
    expect(within(screen.getByTestId('comic-panels')).getAllByRole('listitem')).toHaveLength(4)
    expect(screen.getByRole('heading', { level: 3, name: 'Knowledge point' })).toBeInTheDocument()
    expect(screen.getByText(car.point)).toBeInTheDocument()
    expect(screen.getByText('Fact card 2 collected')).toBeInTheDocument()
    expect(screen.getByText('Next: the quiz')).toBeInTheDocument()
  })

  it('names the speaker of a bubble for screen readers', () => {
    show()
    const first = within(screen.getByTestId('comic-panels')).getAllByRole('listitem')[0]
    expect(first.textContent).toContain('Dot says: Nice screen you have in here.')
    const third = within(screen.getByTestId('comic-panels')).getAllByRole('listitem')[2]
    expect(third.textContent).toContain('Pip says: The same Linux I am learning?')
  })

  it('a panel has a caption or a bubble, never both', () => {
    for (const comic of COMICS) {
      const { unmount } = render(
        <KnowledgeBreak comic={comic} levelNumber={1} levelTitle="A level" steps={2} stepsBefore={1} next="the quiz" onDone={() => {}} />,
      )
      for (const item of within(screen.getByTestId('comic-panels')).getAllByRole('listitem')) {
        const bubbles = item.querySelectorAll('p[class*="bubble"]').length
        const captions = item.querySelectorAll('p[class*="caption"]').length
        expect(bubbles + captions).toBe(1)
      }
      unmount()
    }
  })

  it('shows a caption with its speaker in bold, and the words on the screen as real text', () => {
    show(hobby)
    const items = within(screen.getByTestId('comic-panels')).getAllByRole('listitem')
    expect(within(items[3]).getByText('Pip:').tagName).toBe('STRONG')
    expect(items[1].textContent).toContain('On the screen: comp.os.minix · 25 Aug 1991')
    expect(items[1].textContent).toContain('"just a hobby, won\'t be big')
  })

  it('Read as text swaps the pictures for the same words in a numbered list, and back', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Read as text' }))
    expect(screen.queryByTestId('comic-panels')).toBeNull()
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    const lines = within(screen.getByTestId('comic-text')).getAllByRole('listitem')
    expect(lines.map((li) => li.textContent)).toEqual(car.panels.map(panelText))
    expect(screen.getByText(car.point)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show the pictures' }))
    expect(screen.getAllByRole('img')).toHaveLength(4)
  })

  it('has one button, Back to the lesson, and it moves on', () => {
    const onDone = vi.fn()
    show(car, onDone)
    fireEvent.click(screen.getByRole('button', { name: 'Back to the lesson' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('the trail shows the break as the current chip between step 1 and step 2', () => {
    show()
    const steps = [...document.querySelectorAll('ol[aria-hidden="true"] > li')]
    expect(steps.map((li) => li.textContent)).toEqual(['1', 'Knowledge break', '2'])
    expect(steps.map((li) => li.getAttribute('data-step'))).toEqual(['done', 'current', 'todo'])
  })
})

function openLevel(id: string) {
  render(
    <MemoryRouter initialEntries={[`/level/${id}`]}>
      <ProgressProvider>
        <Routes>
          <Route path="/level/:id" element={<LevelPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

function toEndOfLesson(finish: string) {
  while (!screen.queryByRole('button', { name: finish })) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  fireEvent.click(screen.getByRole('button', { name: finish }))
}

describe('the knowledge break in a level', () => {
  beforeEach(() => {
    localStorage.clear()
    clearAllLevelPlaces()
  })

  it('comes between the lesson and the quiz, and is saved as seen', () => {
    openLevel(QUIZ_LEVEL.id)
    expect(loadProgress().breaksSeen).toEqual({})
    toEndOfLesson('Take the quiz')
    expect(screen.getByRole('heading', { level: 2, name: 'A hobby in Helsinki' })).toBeInTheDocument()
    expect(screen.getByText('Level 8 · A quiz with a comic · about 1 minute')).toBeInTheDocument()
    // The level's title is still the page's one main heading.
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['A quiz with a comic'])
    expect(loadProgress().breaksSeen).toEqual({ 'a-hobby-in-helsinki': true })
    expect(loadProgress().completed).toEqual({})

    fireEvent.click(screen.getByRole('button', { name: 'Back to the lesson' }))
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(1)
  })

  it('is not shown again when the lesson is reviewed from the quiz', () => {
    openLevel(QUIZ_LEVEL.id)
    toEndOfLesson('Take the quiz')
    fireEvent.click(screen.getByRole('button', { name: 'Back to the lesson' }))
    fireEvent.click(screen.getByRole('button', { name: 'Review lesson' }))
    toEndOfLesson('Take the quiz')
    expect(screen.queryByRole('heading', { name: 'A hobby in Helsinki' })).toBeNull()
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(1)
  })

  it('a level without a comic goes straight from the lesson to the test', () => {
    openLevel(PLAIN_QUIZ_LEVEL.id)
    toEndOfLesson('Take the quiz')
    expect(screen.queryByRole('button', { name: 'Back to the lesson' })).toBeNull()
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(1)
  })
})

describe('breaks seen in saved progress', () => {
  it('a save from before knowledge breaks loads with none seen and loses nothing', () => {
    const old = JSON.stringify({
      version: 2,
      completed: { 'w1-l1-what-is-linux': true },
      clearedAt: { 'w1-l1-what-is-linux': '2026-12-08T17:30:00.000Z' },
      introSeen: true,
      secrets: {},
      bonusXp: 10,
      skippedTo: 0,
    })
    const p = readProgress(old)
    expect(p).toEqual({ ...JSON.parse(old), breaksSeen: {}, tasksDone: {} })
  })

  it('a version 1 save loads too', () => {
    expect(readProgress(JSON.stringify({ version: 1, completed: { a: true }, introSeen: true }))?.breaksSeen).toEqual({})
  })

  it('marks a break once, keeps what is saved and ignores a broken value', () => {
    const once = withBreakSeen(defaultProgress(), 'it-is-in-the-car')
    expect(once.breaksSeen).toEqual({ 'it-is-in-the-car': true })
    expect(withBreakSeen(once, 'it-is-in-the-car')).toBe(once)
    expect(readProgress(JSON.stringify(once))?.breaksSeen).toEqual({ 'it-is-in-the-car': true })
    expect(readProgress(JSON.stringify({ ...once, breaksSeen: 'x' }))?.breaksSeen).toEqual({})
    // A comic this build does not know (a save from a later build) is kept.
    expect(readProgress(JSON.stringify({ ...once, breaksSeen: { later: true } }))?.breaksSeen).toEqual({ later: true })
  })

  it('a save code carries it, and a save code made before it still reads', () => {
    const withBreak = { 'plq.progress': JSON.stringify(withBreakSeen(defaultProgress(), 'a-hobby-in-helsinki')) }
    const read = readSaveCode(makeSaveCode(withBreak))
    expect(read.ok && readProgress(read.data['plq.progress'])?.breaksSeen).toEqual({ 'a-hobby-in-helsinki': true })
    const before = { 'plq.progress': JSON.stringify({ version: 2, completed: {}, clearedAt: {}, introSeen: false, secrets: {}, bonusXp: 0, skippedTo: 0 }) }
    const older = readSaveCode(makeSaveCode(before))
    expect(older.ok && readProgress(older.data['plq.progress'])?.breaksSeen).toEqual({})
  })
})
