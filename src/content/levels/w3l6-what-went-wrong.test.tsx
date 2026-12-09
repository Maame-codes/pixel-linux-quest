import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SpotPlayer } from '../../game/SpotPlayer'
import { spotAsQuiz, spotTranscript } from '../../game/spot'
import type { SpotTest } from '../types'
import { whatWentWrong } from './w3l6-what-went-wrong'

if (whatWentWrong.test.kind !== 'spot') throw new Error('expected a spot the mistake test')
const test: SpotTest = whatWentWrong.test

const P = 'pip@island:~$'

/** What the learner reads in each case, line for line. These are the messages of GNU coreutils, findutils and bash. */
const SESSIONS: string[][] = [
  [`${P} ls`, 'cache  site.conf', `${P} rm cache`, "rm: cannot remove 'cache': Is a directory"],
  [`${P} ls`, 'Notes.txt  todo.txt', `${P} cat notes.txt`, 'cat: notes.txt: No such file or directory'],
  [
    `${P} whoami`,
    'pip',
    `${P} ls -l door-code.txt`,
    '-rw------- 1 root root 28 Nov 20 09:14 door-code.txt',
    `${P} cat door-code.txt`,
    'cat: door-code.txt: Permission denied',
  ],
  [`${P} cp photos photos-backup`, "cp: -r not specified; omitting directory 'photos'", `${P} ls`, 'photos'],
  [
    'pip@island:~/server$ ls',
    'access.log  error.log  old',
    'pip@island:~/server$ find . -name *.log',
    "find: paths must precede expression: `error.log'",
    "find: possible unquoted pattern after predicate `-name'?",
  ],
]

function renderLevel(onCompleted = vi.fn()) {
  render(
    <MemoryRouter>
      <SpotPlayer test={test} xp={60} clearMessage="Done." nextHref={null} onReviewLesson={() => {}} onCompleted={onCompleted} />
    </MemoryRouter>,
  )
  return onCompleted
}

function answer(option: string, advance: string) {
  fireEvent.click(screen.getByText(option))
  fireEvent.click(screen.getByRole('button', { name: advance }))
}

describe('What Went Wrong? (World 3, level 6)', () => {
  it('has five cases', () => {
    expect(test.cases).toHaveLength(5)
  })

  it('shows exactly what a real terminal prints in every case', () => {
    expect(test.cases.map((c) => spotTranscript(c).map((line) => line.text))).toEqual(SESSIONS)
  })

  it('colours the typed lines, the output and the errors differently', () => {
    expect(spotTranscript(test.cases[0]).map((line) => line.tone)).toEqual(['in', 'out', 'in', 'err'])
  })

  it('asks "What went wrong?" with the case’s own options', () => {
    const quiz = spotAsQuiz(test)
    expect(quiz.questions).toHaveLength(5)
    for (const [i, question] of quiz.questions.entries()) {
      expect(question.prompt).toBe('What went wrong?')
      expect(question.options).toBe(test.cases[i].options)
      expect(question.correct).toBe(test.cases[i].correct)
    }
  })

  it('shows the goal and the terminal session above the question', () => {
    renderLevel()
    expect(screen.getByRole('heading', { name: 'Spot the mistake' })).toBeInTheDocument()
    expect(screen.getByText('Spot the mistake: mistake 1 of 5')).toBeInTheDocument()
    expect(screen.getByText(test.cases[0].goal)).toBeInTheDocument()
    const session = screen.getByRole('group', { name: 'What the terminal showed' })
    expect([...session.children].map((line) => line.textContent)).toEqual(SESSIONS[0])
    expect(screen.getByRole('radiogroup', { name: 'What went wrong?' })).toBeInTheDocument()
  })

  it('explains the clue once an answer is picked', () => {
    renderLevel()
    fireEvent.click(screen.getByText(test.cases[0].options[0]))
    expect(screen.getByText('Not quite.')).toBeInTheDocument()
    expect(screen.getByText(test.cases[0].explain)).toBeInTheDocument()
  })

  it('clears the level when every mistake is spotted', () => {
    const onCompleted = renderLevel()
    test.cases.forEach((c, i) => answer(c.options[c.correct], i === test.cases.length - 1 ? 'See results' : 'Next'))
    expect(screen.getByText(/Level clear/)).toBeInTheDocument()
    expect(onCompleted).toHaveBeenCalledTimes(1)
  })

  it('still clears with one wrong answer, and not with two', () => {
    const wrong = (i: number) => test.cases[i].options[(test.cases[i].correct + 1) % test.cases[i].options.length]
    const onCompleted = renderLevel()
    test.cases.forEach((c, i) => answer(i === 0 ? wrong(i) : c.options[c.correct], i === 4 ? 'See results' : 'Next'))
    expect(onCompleted).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /Play again|Replay/ }))
    test.cases.forEach((c, i) => answer(i < 2 ? wrong(i) : c.options[c.correct], i === 4 ? 'See results' : 'Next'))
    expect(screen.getByText('You scored 3 / 5')).toBeInTheDocument()
    expect(onCompleted).toHaveBeenCalledTimes(1)
  })

  it('has no em or en dash in anything on screen', () => {
    const texts = [
      whatWentWrong.title,
      whatWentWrong.blurb,
      ...whatWentWrong.lessonPages,
      ...whatWentWrong.recap,
      ...test.cases.flatMap((c) => [c.goal, c.explain, ...c.options]),
    ]
    for (const text of texts) expect(text).not.toMatch(/[–—]/)
  })
})
