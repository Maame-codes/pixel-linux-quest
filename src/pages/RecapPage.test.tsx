import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { reloadSettings } from '../arcade/settings'
import { getLevel, getLevelsByWorld, LEVELS } from '../content/levels'
import { defaultProgress } from '../game/progress'
import { recapsByWorld } from '../game/recaps'
import { QUIZ_LEVEL } from '../test/quizLevel'

// A quiz level with a comic, for tests only (no real level is one any more).
vi.mock('../content/levels', async (original) => (await import('../test/quizLevel')).withQuizLevels(await original()))

const W1 = getLevelsByWorld(1).map((l) => l.id)

function save(completed: string[]) {
  localStorage.setItem(
    'plq.progress',
    JSON.stringify({ version: 1, completed: Object.fromEntries(completed.map((id) => [id, true])), introSeen: true }),
  )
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

/** The text of a recap point as it reads on screen (no markdown marks). */
const plain = (point: string) => point.replace(/\*\*|`/g, '')

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
})

describe('recapsByWorld', () => {
  it('lists every world that has levels, and hides the recap of uncleared levels', () => {
    const fresh = recapsByWorld(defaultProgress())
    expect(fresh.map((w) => w.world.num)).toEqual([1, 2, 3])
    expect(fresh.flatMap((w) => w.entries).length).toBe(LEVELS.length)
    expect(fresh.every((w) => w.cleared === 0 && w.entries.every((e) => e.recap === null))).toBe(true)

    const some = recapsByWorld({ ...defaultProgress(), completed: { [W1[0]]: true, 'w2-l1-first-commands': true } })
    expect(some.map((w) => w.cleared)).toEqual([1, 1, 0])
    expect(some[0].entries.map((e) => e.recap !== null)).toEqual([true, false, false])
    expect(some[0].entries[0].recap).toBe(getLevel(W1[0])!.recap)
  })

  it('does not show a recap just because a world was unlocked by skipping ahead', () => {
    const skipped = recapsByWorld({ ...defaultProgress(), skippedTo: 3 })
    expect(skipped.every((w) => w.cleared === 0)).toBe(true)
  })
})

describe('recap page', () => {
  it('shows nothing but locked cards before the first level is cleared', () => {
    renderAt('/recap')
    expect(screen.getByRole('heading', { level: 1, name: 'What you learned' })).toBeInTheDocument()
    expect(screen.getByText(`0 / ${LEVELS.length} recaps`)).toBeInTheDocument()
    expect(screen.getByText(/Clear your first level and its recap lands on this page/)).toBeInTheDocument()
    expect(screen.getAllByText('Clear this level to see its recap.')).toHaveLength(LEVELS.length)
    for (const level of LEVELS) {
      expect(screen.queryByText(plain(level.recap[0])), level.id).toBeNull()
    }
    expect(screen.getByRole('link', { name: 'Start level 1' })).toHaveAttribute('href', `/level/${W1[0]}`)
  })

  it('shows the recap of cleared levels only, grouped by world', () => {
    save([...W1, 'w2-l1-first-commands'])
    renderAt('/recap')
    expect(screen.getByText(`4 / ${LEVELS.length} recaps`)).toBeInTheDocument()

    const world1 = screen.getByRole('region', { name: 'World 1: Penguin Island' })
    expect(within(world1).getByText('3 of 3 cleared')).toBeInTheDocument()
    for (const id of W1) {
      const level = getLevel(id)!
      expect(within(world1).getByRole('heading', { level: 3, name: new RegExp(`Level ${level.level}: `) })).toBeInTheDocument()
      expect(within(world1).getAllByRole('listitem').length).toBeGreaterThanOrEqual(6)
    }
    expect(within(world1).queryByText('Clear this level to see its recap.')).toBeNull()

    const world2 = screen.getByRole('region', { name: 'World 2: Command Caves' })
    expect(within(world2).getByText('1 of 5 cleared')).toBeInTheDocument()
    expect(within(world2).getAllByText('Clear this level to see its recap.')).toHaveLength(4)
    expect(within(world2).getAllByRole('link', { name: 'Play this level again' })).toHaveLength(1)
    expect(within(world2).queryByText(plain(getLevel('w2-l2-moving-around')!.recap[0]))).toBeNull()

    const world3 = screen.getByRole('region', { name: 'World 3: File Forest' })
    expect(within(world3).getByText('0 of 7 cleared')).toBeInTheDocument()
    expect(screen.queryByText(/Clear your first level/)).toBeNull()
  })

  it('is linked from the map', () => {
    renderAt('/map')
    fireEvent.click(screen.getByRole('button', { name: 'Tools' }))
    fireEvent.click(screen.getByRole('link', { name: 'Recaps' }))
    expect(screen.getByRole('heading', { level: 1, name: 'What you learned' })).toBeInTheDocument()
  })
})

describe('recap on the level clear screen', () => {
  it('shows after a challenge is cleared, and the recap page then has it', () => {
    // A level that is still lesson pages and then a quest: the first of World 3.
    const before = [...W1, ...getLevelsByWorld(2).map((l) => l.id)]
    save(before)
    const level = getLevel('w3-l1-copy-and-move')!
    if (level.tasks || level.test.kind !== 'challenge') throw new Error('expected lesson pages, then a quest')
    renderAt(`/level/${level.id}`)
    for (let i = 0; i < level.lessonPages.length - 1; i++) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start quest' }))
    expect(screen.queryByRole('heading', { name: 'You learned' })).toBeNull()

    for (const objective of level.test.objectives) type(objective.answer)
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    const card = screen.getByRole('heading', { name: 'You learned' }).closest('section')!
    expect(within(card).getAllByRole('listitem')).toHaveLength(level.recap.length)

    fireEvent.click(within(card).getByRole('link', { name: 'See all your recaps' }))
    expect(screen.getByText(`${before.length + 1} / ${LEVELS.length} recaps`)).toBeInTheDocument()
  })

  it('shows after a quiz is passed, and not after a failed one', () => {
    const level = QUIZ_LEVEL
    if (level.test.kind !== 'quiz') throw new Error('expected a quiz')
    const questions = level.test.questions
    renderAt(`/level/${level.id}`)
    for (let i = 0; i < level.lessonPages.length - 1; i++) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Take the quiz' }))
    // The level's knowledge break, where it has one, sits between the lesson and the quiz.
    const afterBreak = screen.queryByRole('button', { name: 'Back to the lesson' })
    if (afterBreak) fireEvent.click(afterBreak)

    const answerAll = (right: boolean) => {
      for (const q of questions) {
        fireEvent.click(screen.getAllByRole('radio')[right ? q.correct : (q.correct + 1) % q.options.length])
        fireEvent.click(screen.getByRole('button', { name: /^(Next|See results)$/ }))
      }
    }
    answerAll(false)
    expect(screen.queryByRole('heading', { name: 'You learned' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    answerAll(true)
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    const card = screen.getByRole('heading', { name: 'You learned' }).closest('section')!
    expect(within(card).getAllByRole('listitem')).toHaveLength(level.recap.length)
  })
})
