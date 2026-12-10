import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { LEVELS } from '../content/levels'
import { ProgressProvider } from '../game/ProgressContext'
import { SiteHeader } from './SiteHeader'

function Where() {
  const { pathname, hash, search } = useLocation()
  return <p data-testid="where">{pathname + search + hash}</p>
}

function renderHeader(path = '/map') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <Routes>
          <Route
            path="*"
            element={
              <>
                <SiteHeader />
                <Where />
                <button type="button">Outside</button>
              </>
            }
          />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

const box = () => screen.getByRole('combobox', { name: 'Search' })
const list = () => screen.queryByRole('listbox', { name: 'Search results' })
const options = () => within(list()!).getAllByRole('option')
const type = (text: string) => fireEvent.change(box(), { target: { value: text } })
const where = () => screen.getByTestId('where').textContent

describe('the search box in the top menu', () => {
  beforeEach(() => localStorage.clear())

  it('is a labelled combobox inside the main menu, closed until something is typed', () => {
    renderHeader()
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('search')).toContainElement(box())
    expect(box()).toHaveAttribute('aria-expanded', 'false')
    expect(box()).toHaveAttribute('aria-autocomplete', 'list')
    expect(box()).not.toHaveAttribute('aria-activedescendant')
    expect(list()).toBeNull()
    expect(screen.getByTestId('search-count')).toHaveTextContent('')
  })

  it('shows results as they are typed, and says how many there are', () => {
    renderHeader()
    type('kernel')
    expect(box()).toHaveAttribute('aria-expanded', 'true')
    expect(box()).toHaveAttribute('aria-controls', list()!.id)
    expect(options().length).toBeGreaterThan(0)
    expect(options()[0]).toHaveTextContent('Glossary')
    expect(options()[0]).toHaveTextContent('kernel')
    expect(screen.getByTestId('search-count')).toHaveTextContent(new RegExp(`^${options().length} results?$`))
  })

  it('says "No results" when nothing matches', () => {
    renderHeader()
    type('zzzzqq')
    expect(list()).toBeNull()
    expect(box()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByTestId('search-count')).toHaveTextContent('No results')
  })

  it('the arrow keys move through the results while the focus stays in the box', () => {
    renderHeader()
    box().focus()
    type('e')
    const all = options()
    expect(all.length).toBeGreaterThan(2)
    expect(box()).toHaveAttribute('aria-activedescendant', all[0].id)
    expect(all[0]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    expect(box()).toHaveAttribute('aria-activedescendant', all[1].id)
    expect(all[1]).toHaveAttribute('aria-selected', 'true')
    expect(all[0]).toHaveAttribute('aria-selected', 'false')
    fireEvent.keyDown(box(), { key: 'ArrowUp' })
    fireEvent.keyDown(box(), { key: 'ArrowUp' })
    expect(box()).toHaveAttribute('aria-activedescendant', all[all.length - 1].id)
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    expect(box()).toHaveAttribute('aria-activedescendant', all[0].id)
    expect(box()).toHaveFocus()
  })

  it('Enter opens the result: a glossary word goes to its place in the glossary', () => {
    renderHeader()
    type('kernel')
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(where()).toBe('/glossary#word-kernel')
    expect(box()).toHaveValue('')
    expect(list()).toBeNull()
  })

  it('a click opens a result too', () => {
    renderHeader()
    type(LEVELS[0].title)
    fireEvent.click(options()[0])
    expect(where()).toBe(`/level/${LEVELS[0].id}`)
  })

  it('a locked level says Locked and goes to the map, not to the level', () => {
    renderHeader('/glossary')
    const last = LEVELS[LEVELS.length - 1]
    type(last.title)
    const option = options().find((o) => o.textContent?.includes(last.title))!
    expect(option).toHaveTextContent('Locked')
    fireEvent.click(option)
    expect(where()).toBe('/map')
  })

  it('a locked command shows as ??? with where it unlocks, and goes to the spellbook', () => {
    renderHeader()
    type('ls')
    const option = options().find((o) => o.textContent?.includes('Command'))!
    expect(option).toHaveTextContent('???')
    expect(option).toHaveTextContent('Locked')
    expect(option).toHaveTextContent('Unlocks in World 2')
    fireEvent.click(option)
    expect(where()).toMatch(/^\/spellbook#spells-\d+$/)
  })

  it('an unlocked command goes to its row in the spellbook', () => {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({
        version: 1,
        completed: Object.fromEntries(LEVELS.map((l) => [l.id, true])),
        introSeen: true,
        secrets: {},
        bonusXp: 0,
      }),
    )
    renderHeader()
    type('ls')
    expect(options()[0]).toHaveTextContent('ls')
    expect(options()[0]).not.toHaveTextContent('Locked')
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(where()).toBe('/spellbook#spell-ls')
  })

  it('Escape closes the list and empties the box', () => {
    renderHeader()
    box().focus()
    type('kernel')
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(list()).toBeNull()
    expect(box()).toHaveValue('')
    expect(box()).toHaveFocus()
    expect(screen.getByTestId('search-count')).toHaveTextContent('')
  })

  it('a click outside closes the list', () => {
    renderHeader()
    type('kernel')
    expect(list()).not.toBeNull()
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }))
    expect(list()).toBeNull()
    expect(box()).toHaveAttribute('aria-expanded', 'false')
  })

  it('saves nothing and puts nothing in the address', () => {
    renderHeader()
    const before = JSON.stringify({ ...localStorage })
    type('kernel')
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    expect(JSON.stringify({ ...localStorage })).toBe(before)
    expect(sessionStorage.length).toBe(0)
    expect(where()).toBe('/map')
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(where()).not.toContain('?')
    expect(JSON.stringify({ ...localStorage })).not.toContain('kernel')
  })
})
