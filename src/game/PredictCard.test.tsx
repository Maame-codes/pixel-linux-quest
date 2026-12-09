import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { firstCommands } from '../content/levels/w2l1-first-commands'
import { cleanUp } from '../content/levels/w3l2-clean-up'
import type { ChallengeTest } from '../content/types'
import { ChallengePlayer } from './ChallengePlayer'

function challengeOf(level: { test: { kind: string } }): ChallengeTest {
  if (level.test.kind !== 'challenge') throw new Error('expected a challenge test')
  return level.test as ChallengeTest
}

function play(test: ChallengeTest, world: number) {
  const onCompleted = vi.fn()
  render(
    <MemoryRouter>
      <ChallengePlayer test={test} world={world} xp={50} onReviewLesson={() => {}} onCompleted={onCompleted} />
    </MemoryRouter>,
  )
  return onCompleted
}

function type(command: string) {
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: command } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

const question = () => screen.queryByRole('radiogroup')
const verdict = () => screen.queryByRole('status', { name: 'Your prediction' })

describe('predict, then run (World 2, first commands: the question is on pwd)', () => {
  const test = challengeOf(firstCommands)
  const predict = test.objectives[1].predict!

  it('asks only when the objective with the question is the current one', () => {
    play(test, 2)
    expect(question()).toBeNull()
    type('whoami')
    expect(within(question()!).getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByText(predict.prompt)).toBeInTheDocument()
    expect(screen.getByText(/It is not marked, and any answer is fine/)).toBeInTheDocument()
  })

  it('says the guess was right, and points at the line that shows it', () => {
    play(test, 2)
    type('whoami')
    const options = within(question()!).getAllByRole('radio')
    fireEvent.click(options[predict.correct])
    expect(options[predict.correct]).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/Guess saved\. Now run the command/)).toBeInTheDocument()
    expect(verdict()).toBeNull()

    type('pwd')
    const said = within(verdict()!)
    expect(said.getByText('You guessed it!')).toBeInTheDocument()
    expect(said.getByText('/home/pip')).toBeInTheDocument()
    expect(said.getByText(/Look at this line/)).toBeInTheDocument()
    expect(said.getByText(predict.explain)).toBeInTheDocument()
    // The question is gone: the next objective has none.
    expect(question()).toBeNull()

    // Pip's answer stays until the next command.
    type('ls')
    expect(verdict()).toBeNull()
  })

  it('is kind about a wrong guess, says what happened, and still clears the objective', () => {
    const onCompleted = play(test, 2)
    type('whoami')
    const wrong = (predict.correct + 1) % 3
    fireEvent.click(within(question()!).getAllByRole('radio')[wrong])
    type('pwd')

    const said = within(verdict()!)
    expect(said.getByText(/Not this time, and that is fine/)).toBeInTheDocument()
    expect(said.getByText(new RegExp(`You said: ${predict.options[wrong]}`))).toBeInTheDocument()
    expect(said.getByText(new RegExp(`What happened: ${predict.options[predict.correct]}`))).toBeInTheDocument()
    expect(said.getByText('/home/pip')).toBeInTheDocument()

    type('ls')
    expect(onCompleted).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/LEVEL CLEAR/)).toBeInTheDocument()
  })

  it('lets the player change the guess before running, and waits through other commands', () => {
    play(test, 2)
    type('whoami')
    const options = () => within(question()!).getAllByRole('radio')
    fireEvent.click(options()[0])
    fireEvent.click(options()[predict.correct])
    expect(options()[0]).toHaveAttribute('aria-checked', 'false')

    type('ls')
    // Not the command for this objective: the question and the guess stay.
    expect(options()[predict.correct]).toHaveAttribute('aria-checked', 'true')
    expect(verdict()).toBeNull()

    type('pwd')
    expect(within(verdict()!).getByText('You guessed it!')).toBeInTheDocument()
  })

  it('never blocks the terminal: with no guess, the command just runs and Pip says nothing about it', () => {
    const onCompleted = play(test, 2)
    type('whoami')
    expect(question()).not.toBeNull()
    type('pwd')
    expect(verdict()).toBeNull()
    expect(question()).toBeNull()
    type('ls')
    expect(onCompleted).toHaveBeenCalledTimes(1)
  })

  it('starts again with RESTART LEVEL', () => {
    play(test, 2)
    type('whoami')
    fireEvent.click(within(question()!).getAllByRole('radio')[predict.correct])
    type('pwd')
    expect(verdict()).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'RESTART LEVEL' }))
    expect(verdict()).toBeNull()
    type('whoami')
    for (const option of within(question()!).getAllByRole('radio')) expect(option).toHaveAttribute('aria-checked', 'false')
  })
})

describe('predict, then run (World 3, clean up: a command that prints nothing)', () => {
  const test = challengeOf(cleanUp)
  const index = test.objectives.findIndex((o) => o.predict)
  const predict = test.objectives[index].predict!

  it('points at the new prompt when the command is silent, and stops asking if the mission fails', () => {
    play(test, 3)
    for (const obj of test.objectives.slice(0, index)) type(obj.answer)
    fireEvent.click(within(question()!).getAllByRole('radio')[predict.correct])
    type(test.objectives[index].answer)

    const said = within(verdict()!)
    expect(said.getByText('You guessed it!')).toBeInTheDocument()
    expect(said.getByText('pip@island:~$')).toBeInTheDocument()

    // Deleting something important stops the mission: no question is left hanging.
    type('rm thesis.txt')
    expect(screen.getByText('MISSION FAILED')).toBeInTheDocument()
    expect(question()).toBeNull()
  })
})
