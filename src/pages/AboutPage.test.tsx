import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { App } from '../App'
import { FOOTER_LINKS } from '../components/footerData'
import { ABOUT, ABOUT_LINE } from '../content/about'
import { NEW_ISSUE_URL, REPO_URL } from '../site'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

/** Every piece of text the page shows. */
function allText(): string[] {
  return [
    ABOUT_LINE,
    ...ABOUT.flatMap((section) => [
      section.title,
      ...section.paragraphs,
      ...(section.points ?? []),
      ...(section.after ? [section.after] : []),
      ...(section.links ?? []).flatMap((link) => [link.label, link.note]),
    ]),
  ]
}

describe('the About text', () => {
  it('covers who, what for, facts, how it is built and contributing, in that order', () => {
    expect(ABOUT.map((section) => section.id)).toEqual(['who', 'what', 'facts', 'built', 'contribute'])
  })

  it('has no em or en dashes', () => {
    const dash = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`)
    for (const text of allText()) expect(text).not.toMatch(dash)
  })

  it('says it is built with Claude Code and that the maintainer reviews and merges', () => {
    const built = ABOUT.find((section) => section.id === 'built')!
    const text = built.paragraphs.join(' ')
    expect(text).toContain('Claude Code')
    expect(text).toMatch(/maintainer reviews/)
    expect(text).toMatch(/merges/)
  })

  it('links only to this site and to the repository, never to an address typed by hand', () => {
    for (const link of ABOUT.flatMap((section) => section.links ?? [])) {
      if ('to' in link) expect(link.to.startsWith('/')).toBe(true)
      else expect(link.href.startsWith(REPO_URL)).toBe(true)
    }
  })

  it('makes no promise it cannot keep: no price, guarantee or "always"', () => {
    for (const text of allText()) expect(text).not.toMatch(/guarantee|always|never wrong|certified|verified/i)
  })
})

describe('the About page', () => {
  it('shows every section with its text', () => {
    renderAt('/about')
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('heading', { level: 1, name: 'About' })).toBeInTheDocument()
    for (const section of ABOUT) {
      const region = within(main.getByRole('region', { name: section.title }))
      for (const text of [...section.paragraphs, ...(section.points ?? [])]) {
        expect(region.getByText(text)).toBeInTheDocument()
      }
    }
  })

  it('links to the contributor guide, the level builder and the issue page', () => {
    renderAt('/about')
    const region = within(screen.getByRole('region', { name: 'How to contribute' }))
    const guide = region.getByRole('link', { name: /Read the contributor guide/ })
    expect(guide).toHaveAttribute('href', `${REPO_URL}/blob/main/CONTRIBUTING.md`)
    expect(region.getByRole('link', { name: 'Build a level' })).toHaveAttribute('href', '/builder')
    expect(region.getByRole('link', { name: /Open an issue/ })).toHaveAttribute('href', NEW_ISSUE_URL)
  })

  it('opens outside links in a new tab and says so', () => {
    renderAt('/about')
    const outside = within(screen.getByRole('main'))
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('http'))
    expect(outside.length).toBeGreaterThan(0)
    for (const link of outside) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveAccessibleName(/opens GitHub in a new tab/)
    }
  })

  it('has no yellow button: there is no main action', () => {
    renderAt('/about')
    expect(within(screen.getByRole('main')).queryByRole('button')).toBeNull()
  })

  it('is linked from the footer, in the About group', () => {
    expect(FOOTER_LINKS).toContainEqual({ group: 'about', order: 10, label: 'About', to: '/about' })
    renderAt('/map')
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
  })
})
