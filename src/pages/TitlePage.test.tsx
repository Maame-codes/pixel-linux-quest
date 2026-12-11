import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { FOOTER_LINKS } from '../components/footerData'
import { getLevel, getLevelsByWorld, LEVEL_ORDER, LEVELS } from '../content/levels'
import { WORLDS } from '../content/worlds'
import { journeyLine } from '../game/landing'
import { CONTRIBUTING_URL } from '../site'

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}

function saveCleared(ids: string[]) {
  localStorage.setItem(
    'plq.progress',
    JSON.stringify({
      version: 2,
      completed: Object.fromEntries(ids.map((id) => [id, true])),
      clearedAt: {},
      introSeen: true,
      secrets: {},
      bonusXp: 0,
      skippedTo: 0,
    }),
  )
}

beforeEach(() => localStorage.clear())

describe('the first page, for a new visitor', () => {
  it('shows the headline, the pitch and Press start, which goes to the story', () => {
    renderLanding()
    expect(screen.getByRole('heading', { level: 1, name: 'Learn Linux the fun way.' })).toBeInTheDocument()
    expect(screen.getByText(/Learn the Linux command line by doing, right in your browser\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Press start' })).toHaveAttribute('href', '/intro')
    expect(screen.getByText('Free. No install. Just you, Pip and the shell.')).toBeInTheDocument()
    expect(screen.getByText('Type a command. Go on, nothing here can break.')).toBeInTheDocument()
  })

  it('has dropped the old tagline and never mentions accounts', () => {
    const { container } = renderLanding()
    expect(container.textContent).not.toMatch(/cool, brief introduction/i)
    expect(container.textContent).not.toMatch(/account|sign in|sign up/i)
  })

  it('has no em or en dash on screen', () => {
    const { container } = renderLanding()
    expect(container.textContent).not.toMatch(/[–—]/)
  })

  it('keeps the try-it terminal usable: typing ls lists the files', () => {
    renderLanding()
    const terminal = within(screen.getByRole('region', { name: 'Try the terminal' }))
    fireEvent.change(terminal.getByRole('textbox'), { target: { value: 'ls' } })
    fireEvent.click(terminal.getByRole('button', { name: 'Run' }))
    expect(terminal.getByText(/You just ran your first Linux command!/)).toBeInTheDocument()
    expect(terminal.getByRole('link', { name: 'Start the quest' })).toHaveAttribute('href', '/intro')
  })

  it('takes its numbers from the content', () => {
    renderLanding()
    const numbers = within(screen.getByRole('region', { name: 'The site in numbers' }))
    expect(numbers.getByText('levels live').nextElementSibling).toHaveTextContent(String(LEVELS.length))
    expect(numbers.getByText('worlds on the map').nextElementSibling).toHaveTextContent(String(WORLDS.length))
    expect(numbers.getByText('things to install').nextElementSibling).toHaveTextContent('0')
  })

  it('explains how it works in three steps', () => {
    renderLanding()
    for (const name of ['1. Read a short lesson', '2. Type real commands', '3. Earn badges']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeInTheDocument()
    }
  })

  it('lists every world with its real level count and topic, then the roadmap', () => {
    renderLanding()
    const journey = within(screen.getByRole('region', { name: 'Your journey' }))
    expect(journey.getByText(journeyLine())).toBeInTheDocument()
    for (const world of WORLDS) {
      const count = getLevelsByWorld(world.num).length
      expect(journey.getByRole('heading', { level: 3, name: world.name })).toBeInTheDocument()
      expect(journey.getByText(world.topic)).toBeInTheDocument()
      expect(journey.getByText(new RegExp(`^World ${world.num} · ${count > 0 ? `${count} levels` : 'being built'}`))).toBeInTheDocument()
    }
    expect(journey.getByRole('heading', { level: 3, name: 'Beyond the castle' })).toBeInTheDocument()
    expect(journey.getByRole('link', { name: 'See the roadmap' })).toHaveAttribute('href', '/roadmap')
    expect(journey.getByRole('link', { name: 'Start here' })).toHaveAttribute('href', '/intro')
  })

  it('has only one yellow button: every other button is outlined', () => {
    const { container } = renderLanding()
    expect(container.querySelectorAll('a[class*="primary"], button[class*="primary"]')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Start here' }).className).toMatch(/secondary/)
  })

  it('shows the tick list and the open source section', () => {
    renderLanding()
    for (const tick of ['Nothing to install', 'You cannot break anything', 'Works on a phone', 'Free and open source']) {
      expect(screen.getByText(tick)).toBeInTheDocument()
    }
    expect(screen.getByRole('heading', { level: 2, name: 'Open source, and growing' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'About the project' })).toHaveAttribute('href', '/about')
    expect(screen.getByRole('link', { name: 'Contribute' })).toHaveAttribute('href', CONTRIBUTING_URL)
  })

  it('has the top bar links', () => {
    renderLanding()
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(nav.getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/#how-it-works')
    expect(nav.getByRole('link', { name: 'Worlds' })).toHaveAttribute('href', '/#worlds')
    expect(nav.getByRole('link', { name: 'Roadmap' })).toHaveAttribute('href', '/roadmap')
    expect(nav.getByRole('link', { name: /^Contribute/ })).toHaveAttribute('href', CONTRIBUTING_URL)
    expect(document.getElementById('how-it-works')).not.toBeNull()
    expect(document.getElementById('worlds')).not.toBeNull()
  })

  it('uses the shared footer: every link group, both notices and the copyright line', () => {
    renderLanding()
    const footer = within(screen.getByRole('contentinfo'))
    const links = footer.getAllByRole('link')
    for (const link of FOOTER_LINKS) {
      // The link that leaves the site also says, for screen readers, that it opens a new tab.
      const found = links.find((a) => a.textContent?.startsWith(link.label) && a.getAttribute('href') === link.to)
      expect(found, link.label).toBeTruthy()
    }
    expect(footer.getByText(/Not affiliated with or endorsed by the Linux Foundation\. Linux is a registered trademark of Linus Torvalds\./)).toBeInTheDocument()
    expect(footer.getByText(/Your progress is saved only in your browser\./)).toBeInTheDocument()
    expect(footer.getByText('© 2026 Pixel Linux Quest')).toBeInTheDocument()
  })
})

describe('the first page, for a returning learner', () => {
  it('shows Continue with the current level in place of Press start', () => {
    saveCleared(LEVEL_ORDER.slice(0, 4))
    renderLanding()
    const next = getLevel(LEVEL_ORDER[4])!
    const number = getLevelsByWorld(next.world).findIndex((l) => l.id === next.id) + 1
    expect(screen.queryByRole('link', { name: 'Press start' })).toBeNull()
    expect(screen.getByRole('link', { name: `Continue level ${number}` })).toHaveAttribute('href', `/level/${next.id}`)
    expect(screen.getByText(new RegExp(`level ${number}: ${next.title}`))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue here' })).toHaveAttribute('href', `/level/${next.id}`)
    expect(screen.queryByRole('link', { name: 'Start here' })).toBeNull()
  })

  it('still has only one yellow button', () => {
    saveCleared(LEVEL_ORDER.slice(0, 4))
    const { container } = renderLanding()
    expect(container.querySelectorAll('a[class*="primary"], button[class*="primary"]')).toHaveLength(1)
  })

  it('goes to the map when every open level is cleared', () => {
    saveCleared(LEVEL_ORDER)
    renderLanding()
    expect(screen.getByRole('link', { name: 'Continue to the map' })).toHaveAttribute('href', '/map')
  })
})

describe('the shared footer on the pages inside', () => {
  it('has the copyright line too', () => {
    render(
      <MemoryRouter initialEntries={['/roadmap']}>
        <App />
      </MemoryRouter>,
    )
    expect(within(screen.getByRole('contentinfo')).getByText('© 2026 Pixel Linux Quest')).toBeInTheDocument()
  })
})
