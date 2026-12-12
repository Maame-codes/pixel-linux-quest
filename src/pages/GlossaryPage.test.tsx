import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { GLOSSARY } from '../content/glossary'
import { ProgressProvider } from '../game/ProgressContext'
import { GlossaryPage } from './GlossaryPage'
import { LevelPage } from './LevelPage'
import { MapPage } from './MapPage'
import { QUIZ_LEVEL } from '../test/quizLevel'

// A quiz level with a comic, for tests only (no real level is one any more).
vi.mock('../content/levels', async (original) => (await import('../test/quizLevel')).withQuizLevels(await original()))

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <Routes>
          <Route path="/map" element={<MapPage />} />
          <Route path="/level/:id" element={<LevelPage />} />
          <Route path="/glossary" element={<GlossaryPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

describe('GlossaryPage', () => {
  it('lists every word with its meaning', () => {
    renderAt('/glossary')
    expect(screen.getByRole('heading', { level: 1, name: "Pip's glossary" })).toBeInTheDocument()
    expect(screen.getAllByRole('term')).toHaveLength(GLOSSARY.length)
    const kernel = document.getElementById('word-kernel')!
    expect(within(kernel).getByText('kernel')).toBeInTheDocument()
    expect(within(kernel).getByText(/core of the operating system/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(`${GLOSSARY.length} words`)
  })

  it('narrows the list as you type, and says so when nothing matches', () => {
    renderAt('/glossary')
    const search = screen.getByLabelText('Find a word')
    fireEvent.change(search, { target: { value: 'distro' } })
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['distribution'])
    expect(screen.getByRole('status')).toHaveTextContent(`1 of ${GLOSSARY.length} words`)
    fireEvent.change(search, { target: { value: 'zzzz' } })
    expect(screen.queryAllByRole('term')).toHaveLength(0)
    expect(screen.getByText(/Pip does not have that word yet/)).toBeInTheDocument()
  })

  it('moves to the word named in the address', () => {
    renderAt('/glossary#word-home-directory')
    expect(document.getElementById('word-home-directory')).toHaveFocus()
    expect(screen.queryByRole('link', { name: /Back to the lesson/ })).toBeNull()
  })

  it('is linked from the map', () => {
    renderAt('/map')
    fireEvent.click(screen.getByRole('button', { name: 'Tools' }))
    fireEvent.click(screen.getByRole('link', { name: 'Glossary' }))
    expect(screen.getByRole('heading', { name: "Pip's glossary" })).toBeInTheDocument()
  })

  it('opens from a bold word in a lesson, and goes back to the same lesson page', () => {
    renderAt(`/level/${QUIZ_LEVEL.id}`)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('The lesson, 2 of 4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'GNU/Linux' })).toHaveAttribute('href', '/glossary#word-gnu-linux')
    fireEvent.click(screen.getByRole('link', { name: 'kernel' }))

    expect(screen.getByRole('heading', { name: "Pip's glossary" })).toBeInTheDocument()
    expect(document.getElementById('word-kernel')).toHaveFocus()
    fireEvent.click(screen.getByRole('link', { name: /Back to the lesson/ }))
    expect(screen.getByText('The lesson, 2 of 4')).toBeInTheDocument()
  })

  it('leaves bold words that are not in the glossary as plain text', () => {
    renderAt('/level/w3-l2-clean-up')
    expect(screen.getByText('no recycle bin').closest('a')).toBeNull()
  })
})
