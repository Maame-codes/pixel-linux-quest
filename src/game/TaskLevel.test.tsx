import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { getLevel } from '../content/levels'
import type { Objective } from '../content/types'
import { LevelPage } from '../pages/LevelPage'
import { clearAllLevelPlaces } from './levelPlace'
import { clearAllSnapshots } from './levelSnapshots'
import { defaultProgress, loadProgress, readProgress, withLevelCleared, withTasksDone } from './progress'
import { ProgressProvider } from './ProgressContext'

// A level built to the Lesson standard, played like a learner: read, do,
// answer by doing, the knowledge break, the final challenge, the recap.

const ID = 'w1-l2-distro-families'
const level = getLevel(ID)!
const tasks = level.tasks!

function open() {
  return render(
    <MemoryRouter initialEntries={[`/level/${ID}`]}>
      <ProgressProvider>
        <Routes>
          <Route path="/level/:id" element={<LevelPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

function type(line: string) {
  const box = screen.getByRole('textbox')
  fireEvent.change(box, { target: { value: line } })
  fireEvent.keyDown(box, { key: 'Enter' })
}

function readPages() {
  while (!screen.queryByRole('button', { name: 'Start practice' })) click('Next')
  click('Start practice')
}

/** Do every step of the terminal on screen with the content's own answers. */
function doSteps(objectives: Objective[]) {
  for (const step of objectives) {
    if (!step.ask) {
      type(step.answer)
      continue
    }
    const card = within(screen.getByTestId('ask-card'))
    expect(card.getByText(step.ask.question)).toBeInTheDocument()
    fireEvent.click(card.getAllByRole('radio')[step.ask.correct])
    fireEvent.click(card.getByRole('button', { name: 'Check answer' }))
  }
}

beforeEach(() => {
  localStorage.clear()
  clearAllLevelPlaces()
  clearAllSnapshots()
})

describe('a level made of tasks', () => {
  it('starts on the pages of task 1, with the level trail and no second trail', () => {
    open()
    expect(screen.getByText('Task 1 of 6: What a distro is')).toBeInTheDocument()
    expect(screen.getByText('Read, page 1 of 3')).toBeInTheDocument()
    const squares = [...document.querySelectorAll('ol[aria-hidden="true"] > li')].map((li) => li.textContent)
    expect(squares).toEqual(['1', '2', '3', 'Knowledge break', '4', '5', '6'])
    expect(document.querySelectorAll('ol[aria-hidden="true"]')).toHaveLength(1)
  })

  it('answer by doing: a wrong answer gets a nudge and costs nothing, the right one moves on', () => {
    open()
    readPages()
    expect(screen.getByRole('heading', { name: 'Practice' })).toBeInTheDocument()
    expect(screen.queryByTestId('ask-card')).toBeNull()
    type('cat /etc/os-release')
    const card = within(screen.getByTestId('ask-card'))
    const check = card.getByRole('button', { name: 'Check answer' })
    expect(check).toBeDisabled()
    fireEvent.click(card.getByRole('radio', { name: /22\.04/ }))
    fireEvent.click(check)
    expect(card.getByRole('status')).toHaveTextContent('Not 22.04. Look for the line that starts with VERSION_ID.')
    expect(screen.getByTestId('ask-card')).toBeInTheDocument()
    fireEvent.click(card.getByRole('radio', { name: /24\.04/ }))
    fireEvent.click(check)
    expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Right: 24.04')
    expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent('VERSION_ID="24.04"')
    // The next step is a command, so the card is gone.
    expect(screen.queryByTestId('ask-card')).toBeNull()
    expect(loadProgress().completed).toEqual({})
  })

  it('a mistake made on purpose shows the real error and Pip explains it', () => {
    open()
    readPages()
    doSteps(tasks[0].practice.objectives.slice(0, 2))
    type('cat etc/os-release')
    expect(screen.getByText('cat: etc/os-release: No such file or directory')).toBeInTheDocument()
    // The step is done: the next one asks for uname.
    type('uname -r')
    expect(screen.getByText('6.8.0-31-generic')).toBeInTheDocument()
    expect(screen.getByTestId('ask-card')).toBeInTheDocument()
  })

  it('finishing a task saves it, and a reload carries on at the next task', () => {
    const first = open()
    readPages()
    doSteps(tasks[0].practice.objectives)
    expect(screen.getByRole('status', { name: 'Task done' })).toHaveTextContent('Task 1 of 6 done')
    expect(screen.getByRole('status', { name: 'Task done' })).toHaveTextContent('Next: task 2, Families and package managers.')
    expect(loadProgress().tasksDone).toEqual({ [ID]: 1 })
    expect(loadProgress().completed).toEqual({})
    // A reload: nothing kept in memory, only what is saved.
    first.unmount()
    clearAllLevelPlaces()
    clearAllSnapshots()
    open()
    expect(screen.getByText('Task 2 of 6: Families and package managers')).toBeInTheDocument()
    expect(screen.getByText('Read, page 1 of 3')).toBeInTheDocument()
  })

  it('Review lesson goes back to the task\'s pages and keeps the terminal', () => {
    open()
    readPages()
    type('cat /etc/os-release')
    click('Review lesson')
    expect(screen.getByText('Read, page 1 of 3')).toBeInTheDocument()
    readPages()
    expect(screen.getByTestId('ask-card')).toBeInTheDocument()
    expect(screen.getAllByText('VERSION_ID="24.04"').length).toBeGreaterThan(0)
  })

  it('plays through: five tasks, the knowledge break after the third, the final challenge with no hints, the recap', () => {
    open()
    tasks.forEach((task, i) => {
      if (i === level.breakAfterTask) {
        expect(screen.getByRole('heading', { level: 2, name: 'It is in the car' })).toBeInTheDocument()
        expect(screen.getByText('Next: task 4, Fixed and rolling releases')).toBeInTheDocument()
        expect(loadProgress().breaksSeen).toEqual({ 'it-is-in-the-car': true })
        click('Back to the lesson')
      }
      expect(screen.getByText(`Task ${i + 1} of 6: ${task.title}`)).toBeInTheDocument()
      readPages()
      doSteps(task.practice.objectives)
      expect(loadProgress().tasksDone[ID]).toBe(i + 1)
      click('Next')
    })

    expect(screen.getByText('Task 6 of 6: Final challenge, no hints')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Final challenge' })).toBeInTheDocument()
    expect(screen.getByText('No hints in the final challenge. Use what you practised in this level.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Review lesson' })).toBeNull()
    if (level.test.kind !== 'challenge') throw new Error('the final challenge is a terminal')
    // A wrong answer in the final challenge gets no nudge.
    type('cat /etc/os-release')
    const card = within(screen.getByTestId('ask-card'))
    fireEvent.click(card.getAllByRole('radio')[0])
    fireEvent.click(card.getByRole('button', { name: 'Check answer' }))
    expect(card.getByRole('status')).toHaveTextContent('Not Ubuntu 22.04. Read what is on the screen again.')
    doSteps(level.test.objectives.slice(1))

    expect(screen.getByText(`Nice work, you cleared ${level.title}.`)).toBeInTheDocument()
    expect(screen.getByText(/A fixed release has versions and long support/)).toBeInTheDocument()
    const saved = loadProgress()
    expect(saved.completed).toEqual({ [ID]: true })
    // The run is over: the next one starts at task 1.
    expect(saved.tasksDone).toEqual({})
  })
})

describe('saved progress and the rebuilt level', () => {
  it('a learner who cleared the old quiz still has the level cleared, and replays from task 1', () => {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({
        version: 2,
        completed: { 'w1-l1-what-is-linux': true, [ID]: true },
        clearedAt: { [ID]: '2026-12-01T10:00:00.000Z' },
        introSeen: true,
        secrets: {},
        bonusXp: 0,
        skippedTo: 0,
      }),
    )
    open()
    expect(loadProgress().completed[ID]).toBe(true)
    expect(loadProgress().clearedAt[ID]).toBe('2026-12-01T10:00:00.000Z')
    expect(screen.getByText('Task 1 of 6: What a distro is')).toBeInTheDocument()
  })

  it('counts finished tasks upwards only, drops the count when the level is cleared and reads only whole numbers', () => {
    const two = withTasksDone(defaultProgress(), ID, 2)
    expect(two.tasksDone).toEqual({ [ID]: 2 })
    expect(withTasksDone(two, ID, 1)).toBe(two)
    expect(withLevelCleared(two, ID, new Date('2026-12-11T12:00:00Z')).tasksDone).toEqual({})
    expect(readProgress(JSON.stringify({ ...two, tasksDone: { a: 2, b: -1, c: 'x', d: 1.5 } }))?.tasksDone).toEqual({ a: 2 })
    expect(readProgress(JSON.stringify({ version: 1, completed: {}, introSeen: false }))?.tasksDone).toEqual({})
  })
})

describe('a level made of tasks with no knowledge break', () => {
  const MOVING = 'w2-l2-moving-around'
  const moving = getLevel(MOVING)!

  it('plays from task 1 to the level clear screen, with no break and no break chip on the trail', () => {
    render(
      <MemoryRouter initialEntries={[`/level/${MOVING}`]}>
        <ProgressProvider>
          <Routes>
            <Route path="/level/:id" element={<LevelPage />} />
          </Routes>
        </ProgressProvider>
      </MemoryRouter>,
    )
    const squares = [...document.querySelectorAll('ol[aria-hidden="true"] > li')].map((li) => li.textContent)
    expect(squares).toEqual(['1', '2', '3', '4', '5', '6'])
    moving.tasks!.forEach((task, i) => {
      expect(screen.getByText(`Task ${i + 1} of 6: ${task.title}`)).toBeInTheDocument()
      readPages()
      doSteps(task.practice.objectives)
      expect(loadProgress().tasksDone[MOVING]).toBe(i + 1)
      click('Next')
      expect(screen.queryByRole('heading', { name: 'Knowledge point' })).toBeNull()
    })
    expect(screen.getByText('Task 6 of 6: Final challenge, no hints')).toBeInTheDocument()
    if (moving.test.kind !== 'challenge') throw new Error('the final challenge is a terminal')
    doSteps(moving.test.objectives)
    expect(screen.getByText(`Nice work, you cleared ${moving.title}.`)).toBeInTheDocument()
    expect(loadProgress().completed).toEqual({ [MOVING]: true })
    expect(loadProgress().breaksSeen).toEqual({})
  })
})
