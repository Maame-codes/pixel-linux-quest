import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { reloadSettings } from '../arcade/settings'
import { getSkipTest, SKIP_TASK_COMMANDS } from '../content/skipTests'
import { loadProgress } from '../game/progress'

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

const next = () => fireEvent.click(screen.getByRole('button', { name: /^(Next|See result)$/ }))

/** Answer the question on screen, right or wrong, and move on. */
function answer(target: number, index: number, right: boolean) {
  const question = getSkipTest(target)!.questions[index]
  expect(screen.getByText(question.prompt)).toBeInTheDocument()
  const pick = right ? question.correct : (question.correct + 1) % question.options.length
  fireEvent.click(screen.getAllByRole('radio')[pick])
  next()
}

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
})

describe('skip ahead on the map', () => {
  it('offers Skip ahead on locked World 2 and World 3, and not on the rest', () => {
    renderAt('/map')
    const select = (world: RegExp) => fireEvent.click(screen.getByRole('button', { name: world }))
    expect(screen.queryByRole('link', { name: /^Skip ahead/ })).toBeNull()
    select(/Command Caves/)
    expect(screen.getByRole('link', { name: 'Skip ahead to Command Caves' })).toHaveAttribute('href', '/skip/2')
    select(/File Forest/)
    expect(screen.getByRole('link', { name: 'Skip ahead to File Forest' })).toHaveAttribute('href', '/skip/3')
    for (const world of [/Process Peaks/, /Text Tundra/, /Script Castle/]) {
      select(world)
      expect(screen.queryByRole('link', { name: /^Skip ahead/ })).toBeNull()
    }
  })
})

describe('skip ahead to World 2', () => {
  it('explains the test before it starts', () => {
    renderAt('/skip/2')
    expect(screen.getByRole('heading', { level: 1, name: 'Skip ahead to World 2' })).toBeInTheDocument()
    expect(screen.getByText(/6 quiz questions about World 1\./)).toBeInTheDocument()
    expect(screen.getByText(/You pass with 5 out of 6 or better/)).toBeInTheDocument()
    expect(screen.getByText(/gives no XP and no badges/)).toBeInTheDocument()
  })

  it('unlocks World 2 with one miss, without clearing a level or giving XP', () => {
    renderAt('/skip/2')
    fireEvent.click(screen.getByRole('button', { name: 'Start the test' }))
    expect(screen.getByText('Question 1 of 6')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    for (let i = 0; i < 6; i++) answer(2, i, i !== 1)

    expect(screen.getByRole('heading', { name: 'World 2 unlocked!' })).toBeInTheDocument()
    expect(screen.getByText(/You got 5 out of 6/)).toBeInTheDocument()
    // The one miss still points at its level.
    const review = screen.getByRole('heading', { name: 'Topics to review' }).closest('section')!
    expect(within(review).getAllByRole('link')).toHaveLength(1)
    expect(within(review).getByRole('link', { name: /World 1, Level 1: What is Linux\?/ })).toHaveAttribute(
      'href',
      '/level/w1-l1-what-is-linux',
    )

    const saved = loadProgress()
    expect(saved.skippedTo).toBe(2)
    expect(saved.completed).toEqual({})
    expect(screen.getByRole('link', { name: 'Go to World 2' })).toHaveAttribute('href', '/level/w2-l1-first-commands')

    fireEvent.click(screen.getByRole('link', { name: 'Back to map' }))
    // The map now opens on World 2: its first level is the one to start, and no XP was given.
    expect(screen.getByRole('button', { name: /Command Caves/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link', { name: 'Skip ahead to Command Caves' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Start level 1' })).toHaveAttribute('href', '/level/w2-l1-first-commands')
    fireEvent.click(screen.getByRole('button', { name: /File Forest/ }))
    expect(screen.getByRole('link', { name: 'Skip ahead to File Forest' })).toBeInTheDocument()
    expect(screen.getAllByText('Level 0, 0 XP').length).toBeGreaterThan(0)
  })

  it('does not unlock with two misses, shows what to review, and lets you try again', () => {
    renderAt('/skip/2')
    fireEvent.click(screen.getByRole('button', { name: 'Start the test' }))
    for (let i = 0; i < 6; i++) answer(2, i, i !== 0 && i !== 4)

    expect(screen.getByRole('heading', { name: 'Not this time' })).toBeInTheDocument()
    expect(screen.getByText(/You got 4 out of 6\. You need 5 to skip ahead\. Nothing is lost/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /World 1, Level 1: What is Linux\?/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /World 1, Level 3: / })).toHaveAttribute('href', '/level/w1-l3-how-it-boots')
    expect(loadProgress().skippedTo).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('Question 1 of 6')).toBeInTheDocument()
    for (let i = 0; i < 6; i++) answer(2, i, true)
    expect(screen.getByRole('heading', { name: 'World 2 unlocked!' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Topics to review' })).toBeNull()
  })
})

describe('skip ahead to World 3', () => {
  function answerQuestions() {
    fireEvent.click(screen.getByRole('button', { name: 'Start the test' }))
    const test = getSkipTest(3)!
    for (let i = 0; i < test.questions.length; i++) answer(3, i, true)
    return test
  }

  it('unlocks World 3 after the questions and the terminal tasks', () => {
    renderAt('/skip/3')
    expect(screen.getByText(/4 quiz questions and 5 terminal tasks about Worlds 1 to 2\./)).toBeInTheDocument()
    const test = answerQuestions()

    test.tasks.forEach(({ task }, i) => {
      expect(screen.getByText(`Terminal task ${5 + i} of 9`)).toBeInTheDocument()
      expect(screen.getByText(task.label)).toBeInTheDocument()
      expect(screen.getByText(`${SKIP_TASK_COMMANDS} commands left for this task.`)).toBeInTheDocument()
      // A look around first is fine: it only uses up one command.
      if (i === 0) {
        type('ls')
        expect(screen.getByText(`${SKIP_TASK_COMMANDS - 1} commands left for this task.`)).toBeInTheDocument()
      }
      type(task.answer)
      expect(screen.getByText('Done. That is the one.')).toBeInTheDocument()
      next()
    })

    expect(screen.getByRole('heading', { name: 'World 3 unlocked!' })).toBeInTheDocument()
    expect(screen.getByText(/You got 9 out of 9/)).toBeInTheDocument()
    expect(loadProgress().skippedTo).toBe(3)
    expect(loadProgress().completed).toEqual({})
    expect(screen.getByRole('link', { name: 'Go to World 3' })).toHaveAttribute('href', '/level/w3-l1-copy-and-move')
  })

  it('counts a task as missed when the commands run out or the player says so', () => {
    renderAt('/skip/3')
    const test = answerQuestions()

    // Task 1: use up every command without doing it.
    for (let i = 0; i < SKIP_TASK_COMMANDS; i++) type('echo hmm')
    expect(screen.getByText(/marked as missed/)).toBeInTheDocument()
    type(test.tasks[0].task.answer)
    expect(screen.getByText(/marked as missed/)).toBeInTheDocument()
    next()

    // Task 2: give up.
    fireEvent.click(screen.getByRole('button', { name: 'I do not know this one' }))
    expect(screen.queryByRole('button', { name: 'I do not know this one' })).toBeNull()
    next()

    for (const { task } of test.tasks.slice(2)) {
      type(task.answer)
      next()
    }
    expect(screen.getByRole('heading', { name: 'Not this time' })).toBeInTheDocument()
    expect(screen.getByText(/You got 7 out of 9/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /World 2, Level 1: / })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /World 2, Level 2: / })).toBeInTheDocument()
    expect(loadProgress().skippedTo).toBe(0)
  })
})

describe('skip ahead when there is nothing to skip', () => {
  it('says so when the world is already open', () => {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({
        version: 1,
        completed: { 'w1-l1-what-is-linux': true, 'w1-l2-distro-families': true, 'w1-l3-how-it-boots': true },
        introSeen: true,
      }),
    )
    renderAt('/skip/2')
    expect(screen.getByText(/World 2, Command Caves is already open/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start the test' })).toBeNull()
  })

  it('says so for a world with no test', () => {
    for (const path of ['/skip/1', '/skip/4', '/skip/banana']) {
      const view = renderAt(path)
      expect(screen.getByText('There is no skip-ahead test for that world.')).toBeInTheDocument()
      view.unmount()
    }
  })
})
