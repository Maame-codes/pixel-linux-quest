import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../../App'
import { DRAFT_NOTE, LEGAL_PAGES, PRIVACY, TERMS, WRITTEN_ON } from '../../content/legal'
import { REPO_URL } from '../../site'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('the privacy and terms pages', () => {
  beforeEach(() => localStorage.clear())

  it.each(LEGAL_PAGES)('$path shows its heading, the draft note first and every section', (page) => {
    renderAt(page.path)
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1, name: page.title })).toBeTruthy()

    const note = within(main).getByRole('note')
    expect(note.textContent).toBe(DRAFT_NOTE)
    const firstSection = within(main).getByRole('heading', { level: 2, name: page.sections[0].heading })
    expect(note.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    for (const section of page.sections) {
      expect(within(main).getByRole('region', { name: section.heading })).toBeTruthy()
    }
    expect(within(main).getByText(WRITTEN_ON)).toBeTruthy()
  })

  it('link to each other', () => {
    const { unmount } = renderAt(PRIVACY.path)
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Read the terms' }).getAttribute('href')).toBe('/terms')
    unmount()
    renderAt(TERMS.path)
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Read the privacy page' }).getAttribute('href')).toBe('/privacy')
  })

  it('the terms page links to the project on GitHub in a new tab, and says so', () => {
    renderAt(TERMS.path)
    const link = within(screen.getByRole('main')).getByRole('link', { name: /The project on GitHub/ })
    expect(link.getAttribute('href')).toBe(REPO_URL)
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(link.textContent).toMatch(/opens GitHub in a new tab/)
  })

  it('have no yellow main button: they are pages to read', () => {
    renderAt(PRIVACY.path)
    expect(within(screen.getByRole('main')).queryAllByRole('button')).toHaveLength(0)
  })

  it('are in the footer', () => {
    renderAt('/map')
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy')
    expect(within(footer).getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/terms')
  })
})
