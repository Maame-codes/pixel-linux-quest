import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { reloadSettings } from '../arcade/settings'
import { ProgressProvider } from '../game/ProgressContext'
import { ExplainPage } from './ExplainPage'
import { MapPage } from './MapPage'
import { TitlePage } from './TitlePage'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <Routes>
          <Route path="/" element={<TitlePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/explain" element={<ExplainPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

function explain(line: string) {
  fireEvent.change(screen.getByLabelText('Command'), { target: { value: line } })
  fireEvent.click(screen.getByRole('button', { name: 'Explain' }))
}

/** The parts list (an ol) in Pip's explanation, one item per part. */
const region = () => screen.getByRole('region', { name: "Pip's explanation" })
const parts = () => [...(region().querySelector('ol')?.children ?? [])] as HTMLElement[]

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
})

describe('Explain a Command page', () => {
  it('breaks a command into labelled parts with a plain English line each', () => {
    renderAt('/explain')
    explain('find . -name "*.log" -delete')
    const items = parts()
    expect(items.map((li) => li.querySelector('code')?.textContent)).toEqual(['find', '.', '-name "*.log"', '-delete'])
    expect(within(items[0]).getByText('Command')).toBeInTheDocument()
    expect(within(items[2]).getByText('Option')).toBeInTheDocument()
    expect(within(items[2]).getByText('Keeps only the names that match *.log.')).toBeInTheDocument()
    expect(within(items[3]).getByText('Unknown')).toBeInTheDocument()
    expect(within(items[3]).getByText(/Pip doesn't know -delete for find yet/)).toBeInTheDocument()
    expect(screen.getByText(/Some of it is new to Pip too/)).toBeInTheDocument()
  })

  it('a Try one example fills the box and explains it', () => {
    renderAt('/explain')
    fireEvent.click(screen.getByRole('button', { name: 'ls -la' }))
    expect(screen.getByLabelText('Command')).toHaveValue('ls -la')
    expect(parts()).toHaveLength(3)
    expect(screen.getByText(/Here is what each one does, in order/)).toBeInTheDocument()
  })

  it('explains an unclosed quote instead of splitting the line', () => {
    renderAt('/explain')
    explain("cat 'notes")
    expect(screen.getByText(/never closed/)).toBeInTheDocument()
    expect(region().querySelector('ol')).toBeNull()
  })

  it('says so for a command Pip does not know', () => {
    renderAt('/explain')
    explain('grep error app.log')
    expect(screen.getByText("Pip doesn't know the command grep yet.")).toBeInTheDocument()
  })

  it('does not save what was typed', () => {
    renderAt('/explain')
    explain('rm -rf secret_project')
    for (let i = 0; i < localStorage.length; i++) {
      expect(localStorage.getItem(localStorage.key(i) ?? '')).not.toContain('secret_project')
    }
  })

  it('is linked from the title page', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Explain a command' })).toHaveAttribute('href', '/explain')
  })

  it('is linked from the world map', () => {
    renderAt('/map')
    fireEvent.click(screen.getByRole('button', { name: 'Tools' }))
    expect(screen.getByRole('link', { name: /^Explain a command$/i })).toHaveAttribute('href', '/explain')
  })
})
