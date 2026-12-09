import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { EXAMPLE_CHALLENGE, EXAMPLE_QUIZ } from '../content/builderExamples'
import { ProgressProvider } from '../game/ProgressContext'
import { buildLevelFile, buildTestFile } from '../game/levelBuilder'
import { routeOf } from '../pageViews'
import { BuilderPage } from './BuilderPage'

function renderBuilder() {
  render(
    <MemoryRouter initialEntries={['/builder']}>
      <ProgressProvider>
        <Routes>
          <Route path="/builder" element={<BuilderPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

const problems = () => screen.getByRole('region', { name: 'Problems to fix' })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const value = (label: RegExp) => (screen.getByLabelText(label) as HTMLTextAreaElement).value

beforeEach(() => {
  localStorage.clear()
})

describe('Level builder page', () => {
  it('says that nothing is saved or sent, and what it cannot do', () => {
    renderBuilder()
    expect(screen.getByRole('heading', { level: 1, name: 'Level builder' })).toBeInTheDocument()
    expect(screen.getByText(/Nothing you type here is saved or sent anywhere/)).toBeInTheDocument()
    expect(screen.getByText(/It cannot tell whether a Linux fact is true/)).toBeInTheDocument()
    expect(screen.getByText(/It cannot write spot the mistake levels/)).toBeInTheDocument()
  })

  it('lists the problems of an empty form, and they follow what is typed', () => {
    renderBuilder()
    expect(within(problems()).getByText('The level needs a title.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Dig a Folder' } })
    expect(within(problems()).queryByText('The level needs a title.')).toBeNull()

    fireEvent.change(screen.getByLabelText('Lesson page 1'), { target: { value: 'Linux — it is everywhere.' } })
    expect(within(problems()).getByText(/Lesson page 1 has an em dash or an en dash/)).toBeInTheDocument()
  })

  it('builds the two files of the example quiz, with where they go', () => {
    renderBuilder()
    click('Load the example quiz')
    expect(within(problems()).getByText(/No problems found/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Your files' })).toBeNull()

    click('Build the files')
    expect(screen.getByRole('heading', { name: 'Your files' })).toBeInTheDocument()
    expect(screen.getByText('src/content/levels/w1l4-meet-the-shell.ts')).toBeInTheDocument()
    expect(screen.getByText('src/content/levels/w1l4-meet-the-shell.test.ts')).toBeInTheDocument()
    expect(value(/^Level file/)).toBe(buildLevelFile(EXAMPLE_QUIZ))
    expect(value(/^Test file/)).toBe(buildTestFile(EXAMPLE_QUIZ))
    expect(screen.getByLabelText(/^Level file/)).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: 'Copy level file' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy test file' })).toBeInTheDocument()
  })

  it('keeps the built files in step with the form, and warns while there are problems', () => {
    renderBuilder()
    click('Load the example quiz')
    click('Build the files')
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Hello, Shell' } })
    expect(value(/^Level file/)).toContain("title: 'Hello, Shell',")
    expect(screen.queryByText(/not ready for a pull request yet/)).toBeNull()

    click('Remove question 5')
    expect(within(problems()).getByText(/A quiz has 5 or 10 questions/)).toBeInTheDocument()
    expect(screen.getByText(/There is still 1 problem to fix/)).toBeInTheDocument()
  })

  it('marks the correct answer of a question', () => {
    renderBuilder()
    const first = screen.getByRole('group', { name: 'Question 1' })
    fireEvent.change(within(first).getByLabelText('Option 1'), { target: { value: 'Yes' } })
    fireEvent.change(within(first).getByLabelText('Option 2'), { target: { value: 'No' } })
    expect(within(problems()).getByText('Question 1 has no correct answer chosen.')).toBeInTheDocument()
    fireEvent.click(within(first).getByRole('radio', { name: /option 2 of question 1/ }))
    expect(within(problems()).queryByText('Question 1 has no correct answer chosen.')).toBeNull()
  })

  it('builds a challenge, and is honest about a check it cannot write', () => {
    renderBuilder()
    click('Load the example challenge')
    expect(within(problems()).getByText(/No problems found/)).toBeInTheDocument()
    click('Build the files')
    expect(value(/^Level file/)).toBe(buildLevelFile(EXAMPLE_CHALLENGE))
    expect(screen.getByText(/needs at least one predict question/)).toBeInTheDocument()

    const last = screen.getByRole('group', { name: 'Objective 5' })
    fireEvent.change(within(last).getByLabelText('When is it done?'), { target: { value: 'todo' } })
    expect(within(last).queryByLabelText('Which command?')).toBeNull()
    expect(within(last).getByText(/under a line marked TODO/)).toBeInTheDocument()
    expect(value(/^Level file/)).toContain('// TODO: the level builder could not write this check.')
    expect(screen.getByText(/One objective has a check marked TODO/)).toBeInTheDocument()
  })

  it('switches between a quiz and a terminal challenge', () => {
    renderBuilder()
    expect(screen.getByRole('group', { name: 'Question 5' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Terminal challenge' }))
    expect(screen.queryByRole('group', { name: 'Question 1' })).toBeNull()
    expect(screen.getByLabelText('Starting files')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Objective 1' })).toBeInTheDocument()
  })

  it('starts again with an empty form', () => {
    renderBuilder()
    click('Load the example quiz')
    click('Build the files')
    click('Start again')
    expect(screen.getByLabelText('Title')).toHaveValue('')
    expect(screen.queryByRole('heading', { name: 'Your files' })).toBeNull()
  })

  it('saves nothing', () => {
    renderBuilder()
    // The site keeps its own notes (progress and so on). The builder adds nothing to them.
    const saved = () => JSON.stringify(Object.entries(localStorage).sort())
    const before = saved()
    click('Load the example quiz')
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Hello, Shell' } })
    click('Build the files')
    expect(saved()).toBe(before)
    expect(before).not.toContain('Shell')
  })

  it('has one main button', () => {
    renderBuilder()
    click('Load the example quiz')
    click('Build the files')
    const main = screen.getAllByRole('button').filter((b) => /primary/.test(b.className))
    expect(main.map((b) => b.textContent)).toEqual(['Build the files'])
  })
})

describe('reaching the level builder', () => {
  it('is a page of the site, linked from the footer', () => {
    render(
      <MemoryRouter initialEntries={['/map']}>
        <App />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('link', { name: 'Build a level' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Level builder' })).toBeInTheDocument()
    expect(routeOf('/builder')).toBe('/builder')
  })
})
