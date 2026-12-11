import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { ProgressProvider } from '../game/ProgressContext'
import { isCurrentEntry, NAV, PRACTICE_MENU, TOOLS_MENU } from './navItems'
import { SiteHeader } from './SiteHeader'

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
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

const nav = () => screen.getByRole('navigation', { name: 'Main' })
const opener = (name: string) => within(nav()).getByRole('button', { name: new RegExp(`^${name}`) })
const menu = (name: string) => within(nav()).queryByRole('list', { name })

describe('the top menu', () => {
  beforeEach(() => localStorage.clear())

  it('has Map, Practice, Tools, Badges and Break room, the star with level and XP, and settings', () => {
    renderHeader()
    expect(NAV.map((entry) => entry.label)).toEqual(['Map', 'Practice', 'Tools', 'Badges', 'Break room'])
    expect(within(nav()).getByRole('link', { name: 'Map' })).toHaveAttribute('href', '/map')
    expect(within(nav()).getByRole('link', { name: 'Badges' })).toHaveAttribute('href', '/badges')
    expect(within(nav()).getByRole('link', { name: 'Break room' })).toHaveAttribute('href', '/break')
    expect(opener('Practice')).toHaveAttribute('aria-expanded', 'false')
    expect(opener('Tools')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByText('Level 0, 0 XP').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('link', { name: 'Pixel Linux Quest' })).toHaveAttribute('href', '/')
  })

  it('Practice opens a small menu: Daily Terminal, Review, Sandbox', () => {
    renderHeader()
    expect(menu('Practice')).toBeNull()
    fireEvent.click(opener('Practice'))
    expect(opener('Practice')).toHaveAttribute('aria-expanded', 'true')
    const links = within(menu('Practice')!).getAllByRole('link')
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Daily Terminal', '/daily'],
      ['Review', '/review'],
      ['Sandbox', '/sandbox'],
    ])
    expect(PRACTICE_MENU.map((item) => item.to)).toEqual(['/daily', '/review', '/sandbox'])
  })

  it('Tools opens a small menu: Explain a Command, Spellbook, Glossary, Try it for real, Recaps, Replay Story, Roadmap', () => {
    renderHeader()
    fireEvent.click(opener('Tools'))
    const links = within(menu('Tools')!).getAllByRole('link')
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Explain a Command', '/explain'],
      ['Spellbook', '/spellbook'],
      ['Glossary', '/glossary'],
      ['Try it for real', '/try/1'],
      ['Recaps', '/recap'],
      ['Replay Story', '/intro'],
      ['Roadmap', '/roadmap'],
    ])
    expect(TOOLS_MENU).toHaveLength(7)
  })

  it('reaches every page the old map buttons linked to', () => {
    const reachable = NAV.flatMap((entry) => (entry.kind === 'link' ? [entry.to] : entry.items.map((item) => item.to)))
    for (const page of ['/daily', '/explain', '/glossary', '/recap', '/spellbook', '/sandbox', '/intro']) {
      expect(reachable, page).toContain(page)
    }
  })

  it('closes on Escape and gives the focus back to its button', () => {
    renderHeader()
    fireEvent.click(opener('Tools'))
    expect(menu('Tools')).not.toBeNull()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(menu('Tools')).toBeNull()
    expect(opener('Tools')).toHaveAttribute('aria-expanded', 'false')
    expect(opener('Tools')).toHaveFocus()
  })

  it('closes on a click outside, and on a touch outside', () => {
    renderHeader()
    fireEvent.click(opener('Practice'))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }))
    expect(menu('Practice')).toBeNull()

    fireEvent.click(opener('Practice'))
    expect(menu('Practice')).not.toBeNull()
    fireEvent.touchStart(screen.getByRole('button', { name: 'Outside' }))
    expect(menu('Practice')).toBeNull()
  })

  it('opening one menu closes the other, and a second press closes it again', () => {
    renderHeader()
    fireEvent.click(opener('Practice'))
    fireEvent.mouseDown(opener('Tools'))
    fireEvent.click(opener('Tools'))
    expect(menu('Practice')).toBeNull()
    expect(menu('Tools')).not.toBeNull()
    fireEvent.click(opener('Tools'))
    expect(menu('Tools')).toBeNull()
  })

  it('works with the keyboard: arrow down opens it on its first link, and the arrows walk the links', () => {
    renderHeader()
    opener('Practice').focus()
    fireEvent.keyDown(opener('Practice'), { key: 'ArrowDown' })
    const links = within(menu('Practice')!).getAllByRole('link')
    expect(links[0]).toHaveFocus()
    fireEvent.keyDown(links[0], { key: 'ArrowDown' })
    expect(links[1]).toHaveFocus()
    fireEvent.keyDown(links[1], { key: 'End' })
    expect(links[2]).toHaveFocus()
    fireEvent.keyDown(links[2], { key: 'ArrowDown' })
    expect(links[0]).toHaveFocus()
    fireEvent.keyDown(links[0], { key: 'ArrowUp' })
    expect(links[2]).toHaveFocus()
  })

  it('goes to the page and closes when a link is chosen', () => {
    renderHeader()
    fireEvent.click(opener('Tools'))
    fireEvent.click(within(menu('Tools')!).getByRole('link', { name: 'Glossary' }))
    expect(screen.getByTestId('where')).toHaveTextContent('/glossary')
    expect(menu('Tools')).toBeNull()
  })

  it('marks the current page, also inside a small menu', () => {
    renderHeader('/sandbox')
    expect(opener('Practice')).toHaveTextContent('you are here')
    expect(opener('Tools')).not.toHaveTextContent('you are here')
    expect(within(nav()).getByRole('link', { name: 'Map' })).not.toHaveAttribute('aria-current')
    fireEvent.click(opener('Practice'))
    expect(within(menu('Practice')!).getByRole('link', { name: 'Sandbox' })).toHaveAttribute('aria-current', 'page')
  })

  it('knows which entry each page belongs to', () => {
    const current = (path: string) => NAV.filter((entry) => isCurrentEntry(entry, path)).map((entry) => entry.label)
    expect(current('/map')).toEqual(['Map'])
    expect(current('/skip/3')).toEqual(['Map'])
    expect(current('/daily')).toEqual(['Practice'])
    expect(current('/practice')).toEqual(['Practice'])
    expect(current('/review')).toEqual(['Practice'])
    expect(current('/spellbook')).toEqual(['Tools'])
    expect(current('/recap')).toEqual(['Tools'])
    expect(current('/badges')).toEqual(['Badges'])
    expect(current('/certificate')).toEqual(['Badges'])
    expect(current('/break')).toEqual(['Break room'])
    expect(current('/')).toEqual([])
  })

  it('on a phone the links fold behind one Menu button, which closes on Escape', () => {
    renderHeader()
    // The button only shows at phone width (CSS), so it is looked up as hidden here.
    const button = document.querySelector(`button[aria-controls="${nav().id}"]`) as HTMLButtonElement
    expect(button).toHaveTextContent('Menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAttribute('aria-controls', nav().id)
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
    fireEvent.click(button)
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }))
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })
})
