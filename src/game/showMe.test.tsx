import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { reloadSettings } from '../arcade/settings'
import { digAFolder } from '../content/levels/w2l4-dig-a-folder'
import type { ChallengeTest, Level } from '../content/types'
import { ChallengePlayer } from './ChallengePlayer'
import { TRIES_BEFORE_SHOW_ME, countTry, isFailedTry, showMeReady, showMeView, solutionOf } from './showMe'

describe('counting failed tries', () => {
  it('a try is a command that ran and did not complete the objective', () => {
    expect(isFailedTry('ls', false)).toBe(true)
    expect(isFailedTry('nosuchcommand', false)).toBe(true)
    expect(isFailedTry('mkdir treasure', true)).toBe(false)
  })

  it('an empty line runs nothing, so it is not a try', () => {
    expect(isFailedTry('', false)).toBe(false)
    expect(isFailedTry('   ', false)).toBe(false)
  })

  it('counts up by one for a failed try and stays put otherwise', () => {
    expect(countTry(0, 'ls', false)).toBe(1)
    expect(countTry(2, 'pwd', false)).toBe(3)
    expect(countTry(2, '', false)).toBe(2)
    expect(countTry(2, 'mkdir treasure', true)).toBe(2)
  })

  it('is ready after 3 failed tries, and not before', () => {
    expect(TRIES_BEFORE_SHOW_ME).toBe(3)
    expect([0, 1, 2, 3, 4].map(showMeReady)).toEqual([false, false, false, true, true])
  })
})

describe('the reveal', () => {
  const withWhy = { answer: 'mkdir treasure', why: 'mkdir makes a new directory.' }

  it('holds the answer and the reason', () => {
    expect(solutionOf(withWhy)).toEqual({ answer: 'mkdir treasure', why: 'mkdir makes a new directory.' })
  })

  it('shows the answer without a reason where none is written', () => {
    expect(solutionOf({ answer: 'ls' })).toEqual({ answer: 'ls', why: null })
    expect(solutionOf({ answer: 'ls', why: '  ' })).toEqual({ answer: 'ls', why: null })
  })

  it('is nothing at all where no answer is written', () => {
    expect(solutionOf({ answer: '' })).toBeNull()
    expect(showMeView({ answer: '' }, 5, true)).toEqual({ kind: 'hidden' })
  })

  it('is hidden before 3 tries, even if it was asked for', () => {
    expect(showMeView(withWhy, 0, false)).toEqual({ kind: 'hidden' })
    expect(showMeView(withWhy, 2, false)).toEqual({ kind: 'hidden' })
    expect(showMeView(withWhy, 2, true)).toEqual({ kind: 'hidden' })
  })

  it('is offered after 3 tries, and shown once asked for', () => {
    expect(showMeView(withWhy, 3, false)).toEqual({ kind: 'offer' })
    expect(showMeView(withWhy, 3, true)).toEqual({ kind: 'shown', solution: solutionOf(withWhy) })
    expect(showMeView(withWhy, 7, true)).toEqual({ kind: 'shown', solution: solutionOf(withWhy) })
  })
})

function testOf(level: Level): ChallengeTest {
  if (level.test.kind !== 'challenge') throw new Error('expected a challenge')
  return level.test
}

function renderLevel(level: Level, test: ChallengeTest = testOf(level)) {
  render(
    <MemoryRouter>
      <ChallengePlayer test={test} world={level.world} xp={level.xp} onCompleted={() => {}} />
    </MemoryRouter>,
  )
}

function type(command: string) {
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: command } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

const showMe = () => screen.queryByRole('button', { name: 'Show me' })

describe('Show me in a level', () => {
  beforeEach(() => {
    localStorage.clear()
    reloadSettings()
  })

  const objectives = testOf(digAFolder).objectives

  it('appears after 3 failed tries on an ordinary objective, and not before', () => {
    renderLevel(digAFolder)
    expect(showMe()).not.toBeInTheDocument()
    type('pwd')
    type('whoami')
    expect(showMe()).not.toBeInTheDocument()
    // An empty line is not a try.
    type('')
    expect(showMe()).not.toBeInTheDocument()
    type('pwd')
    expect(showMe()).toBeInTheDocument()
    // One reveal only: the old button is gone.
    expect(screen.queryByRole('button', { name: 'Show answer' })).not.toBeInTheDocument()
  })

  it('shows the answer and why it works, and types nothing', () => {
    renderLevel(digAFolder)
    for (const line of ['pwd', 'whoami', 'pwd']) type(line)
    expect(screen.queryByText(objectives[0].why!)).not.toBeInTheDocument()
    fireEvent.click(showMe()!)
    expect(screen.getByText(objectives[0].answer, { selector: 'code' })).toBeInTheDocument()
    expect(screen.getByText(objectives[0].why!)).toBeInTheDocument()
    expect(showMe()).not.toBeInTheDocument()
    // Nothing was typed or run for the learner.
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(screen.getByText('Look around with ls').closest('li')).not.toHaveTextContent(/done/i)
  })

  it('counts each objective on its own', () => {
    renderLevel(digAFolder)
    for (const line of ['pwd', 'whoami', 'pwd']) type(line)
    fireEvent.click(showMe()!)
    type(objectives[0].answer)
    // The next objective starts at no tries, with nothing revealed.
    expect(showMe()).not.toBeInTheDocument()
    expect(screen.queryByText(objectives[1].answer, { selector: 'code' })).not.toBeInTheDocument()
    for (const line of ['pwd', 'whoami', 'pwd']) type(line)
    fireEvent.click(showMe()!)
    expect(screen.getByText(objectives[1].answer, { selector: 'code' })).toBeInTheDocument()
    expect(screen.getByText(objectives[1].why!)).toBeInTheDocument()
  })

  it('shows the answer alone where the level has no reason written', () => {
    const test = testOf(digAFolder)
    const bare: ChallengeTest = { ...test, objectives: test.objectives.map((o) => ({ ...o, why: undefined })) }
    renderLevel(digAFolder, bare)
    for (const line of ['pwd', 'whoami', 'pwd']) type(line)
    fireEvent.click(showMe()!)
    expect(screen.getByText('ls', { selector: 'code' })).toBeInTheDocument()
    expect(screen.queryByText(objectives[0].why!)).not.toBeInTheDocument()
  })

  it('changes nothing that is saved', () => {
    renderLevel(digAFolder)
    const saved = () => JSON.stringify(Object.entries(localStorage).filter(([key]) => key !== 'plq.weakSpots'))
    const before = saved()
    for (const line of ['pwd', 'whoami', 'pwd']) type(line)
    fireEvent.click(showMe()!)
    expect(saved()).toBe(before)
  })

  it('Restart level starts the count again', () => {
    renderLevel(digAFolder)
    for (const line of ['pwd', 'whoami', 'pwd']) type(line)
    expect(showMe()).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Restart level' }))
    expect(showMe()).not.toBeInTheDocument()
  })
})
