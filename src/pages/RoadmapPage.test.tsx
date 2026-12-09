import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { getLevelsByWorld } from '../content/levels'
import { ROADMAP } from '../content/roadmap'
import { WORLDS } from '../content/worlds'
import { routeOf } from '../pageViews'
import { NEW_ISSUE_URL } from '../site'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const stops = () => [...document.querySelectorAll<HTMLElement>('[data-stop]')]

describe('the roadmap data', () => {
  it('is the Linux path in three tiers, then the DevOps Engineer and SRE roadmaps', () => {
    expect(ROADMAP.map((path) => [path.title, path.stops.map((stop) => stop.name)])).toEqual([
      ['The Linux path', ['Beginner', 'Intermediate', 'Professional']],
      ['After the Linux path', ['DevOps Engineer roadmap', 'SRE roadmap']],
    ])
    const devops = ROADMAP[1].stops[0]
    expect(devops.topics).toEqual(['Git', 'Bash scripting', 'Docker', 'CI/CD', 'The cloud'])
  })

  it('marks only Beginner as available', () => {
    const all = ROADMAP.flatMap((path) => path.stops)
    expect(all.filter((stop) => stop.state === 'available').map((stop) => stop.id)).toEqual(['beginner'])
    expect(all.filter((stop) => stop.state === 'later')).toHaveLength(4)
  })

  it('gives no dates and makes no promises about certificates', () => {
    const words = ROADMAP.flatMap((path) => [path.title, path.line, ...path.stops.flatMap((s) => [s.name, s.about, ...(s.topics ?? [])])]).join(' ')
    expect(words).not.toMatch(/\b20\d\d\b/)
    expect(words).not.toMatch(/certif|exam|qualif|soon|next (month|year)|Q[1-4]/i)
  })
})

describe('Roadmap page', () => {
  beforeEach(() => localStorage.clear())

  it('shows the paths in order, each stop with its state', () => {
    renderAt('/roadmap')
    expect(screen.getByRole('heading', { level: 1, name: 'Roadmap' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'The Linux path',
      'After the Linux path',
      'Your ideas',
    ])
    expect(stops().map((s) => [within(s).getByRole('heading', { level: 3 }).textContent, s.getAttribute('data-state')])).toEqual([
      ['Beginner', 'available'],
      ['Intermediate', 'later'],
      ['Professional', 'later'],
      ['DevOps Engineer roadmap', 'later'],
      ['SRE roadmap', 'later'],
    ])
    expect(screen.getAllByText('Available now')).toHaveLength(1)
    expect(screen.getAllByText('Coming later')).toHaveLength(4)
    expect(within(stops()[0]).getByText('Available now')).toBeInTheDocument()
  })

  it('lists the six worlds under Beginner and counts the open ones from the real levels', () => {
    renderAt('/roadmap')
    const worlds = within(stops()[0]).getByRole('list', { name: 'The six worlds' })
    const rows = within(worlds).getAllByRole('listitem')
    expect(rows).toHaveLength(6)
    const open = WORLDS.filter((world) => getLevelsByWorld(world.num).length > 0)
    expect(rows.map((row) => row.textContent)).toEqual(
      WORLDS.map((world) => `${world.name}${open.includes(world) ? 'Open' : 'Being built'}`),
    )
    expect(screen.getByText(`${open.length} of 6 worlds are open today. The others are being built.`)).toBeInTheDocument()
    expect(rows.map((row) => row.querySelector('svg')?.getAttribute('data-icon'))).toEqual(WORLDS.map((world) => world.icon))
  })

  it('names the DevOps topics', () => {
    renderAt('/roadmap')
    const topics = within(stops()[3]).getByRole('list', { name: 'Topics of the DevOps Engineer roadmap' })
    expect(within(topics).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Git',
      'Bash scripting',
      'Docker',
      'CI/CD',
      'The cloud',
    ])
  })

  it('has one yellow button, to the map, and a link to suggest ideas', () => {
    renderAt('/roadmap')
    expect(document.querySelectorAll('main [class*="primary"]')).toHaveLength(1)
    expect(within(stops()[0]).getByRole('link', { name: 'Go to the map' })).toHaveAttribute('href', '/map')
    const main = screen.getByRole('main')
    expect(within(main).getByRole('link', { name: /Suggest an idea/ })).toHaveAttribute('href', NEW_ISSUE_URL)
  })

  it('is in the Tools menu, which shows it as the current page, and is a counted page', () => {
    renderAt('/roadmap')
    const tools = screen.getByRole('button', { name: /^Tools/ })
    expect(tools).toHaveTextContent('you are here')
    fireEvent.click(tools)
    expect(screen.getByRole('link', { name: 'Roadmap' })).toHaveAttribute('aria-current', 'page')
    expect(routeOf('/roadmap')).toBe('/roadmap')
  })

  it('is not linked from the map page itself', () => {
    renderAt('/map')
    expect(within(screen.getByRole('main')).queryByRole('link', { name: /roadmap/i })).toBeNull()
  })
})
