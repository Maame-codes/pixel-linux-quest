import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { FOOTER_LINKS } from '../components/footerData'
import { WHATS_NEW } from '../content/whatsNew'
import { formatDate, groupByDay } from '../game/whatsNew'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe("the What's new page", () => {
  beforeEach(() => localStorage.clear())

  it('has one heading and every update, newest first', () => {
    renderAt('/whats-new')
    expect(screen.getByRole('heading', { level: 1, name: "What's new" })).toBeTruthy()
    const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
    expect(titles).toEqual(WHATS_NEW.map((entry) => entry.title))
    for (const entry of WHATS_NEW) expect(screen.getByText(entry.text)).toBeTruthy()
  })

  it('groups the updates under a date heading, written out in full', () => {
    renderAt('/whats-new')
    const days = groupByDay(WHATS_NEW)
    const headings = screen.getAllByRole('heading', { level: 2 }).filter((heading) => heading.querySelector('time'))
    expect(headings.map((heading) => heading.textContent)).toEqual(days.map((day) => formatDate(day.date)))
    const first = days[0]
    const section = screen.getByRole('region', { name: first.heading })
    expect(within(section).getAllByRole('listitem')).toHaveLength(first.entries.length)
    expect(section.querySelector('time')?.getAttribute('datetime')).toBe(first.date)
  })

  it('links an update to its page', () => {
    renderAt('/whats-new')
    for (const entry of WHATS_NEW) {
      if (!entry.to || !entry.toLabel) continue
      expect(screen.getByRole('link', { name: entry.toLabel }).getAttribute('href')).toBe(entry.to)
    }
  })

  it('has no yellow button: there is no main action', () => {
    renderAt('/whats-new')
    const main = document.querySelector('main')
    expect(main).toBeTruthy()
    expect(main?.querySelectorAll('button')).toHaveLength(0)
  })

  it('is in the footer', () => {
    expect(FOOTER_LINKS).toContainEqual({ group: 'about', order: 20, label: "What's new", to: '/whats-new' })
    renderAt('/map')
    const footer = document.querySelector('footer')
    expect(footer).toBeTruthy()
    expect(within(footer as HTMLElement).getByRole('link', { name: "What's new" }).getAttribute('href')).toBe('/whats-new')
  })
})
