import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { getLevelsByWorld, LEVELS } from '../content/levels'

function renderMap() {
  return render(
    <MemoryRouter initialEntries={['/map']}>
      <App />
    </MemoryRouter>,
  )
}

/** Save progress with the first `n` levels cleared. */
function saveCleared(n: number) {
  const completed = Object.fromEntries(LEVELS.slice(0, n).map((level) => [level.id, true]))
  localStorage.setItem(
    'plq.progress',
    JSON.stringify({ version: 2, completed, clearedAt: {}, introSeen: true, secrets: {}, bonusXp: 0, skippedTo: 0 }),
  )
}

const trail = () => screen.getByRole('list', { name: 'Worlds' })
const tile = (name: RegExp) => within(trail()).getByRole('button', { name })
const panel = () => screen.getByRole('region', { name: /./ })

describe('World map', () => {
  beforeEach(() => localStorage.clear())

  it('shows the six worlds as a trail of buttons under "Your journey"', () => {
    renderMap()
    expect(screen.getByRole('heading', { level: 1, name: 'Your journey' })).toBeInTheDocument()
    const tiles = within(trail()).getAllByRole('button')
    expect(tiles).toHaveLength(6)
    expect(tiles.map((t) => t.textContent)).toEqual([
      'World 1: Penguin IslandYou are here',
      'World 2: Command Caves5 levels',
      'World 3: File Forest7 levels',
      'World 4: Process PeaksLocked',
      'World 5: Text TundraLocked',
      'World 6: Script CastleLocked',
    ])
  })

  it('puts Pip on the current world, a flag on cleared worlds and a padlock on locked ones', () => {
    saveCleared(getLevelsByWorld(1).length + 2)
    renderMap()
    const stops = within(trail()).getAllByRole('listitem')
    expect(stops.map((s) => s.getAttribute('data-state'))).toEqual(['cleared', 'here', 'open', 'locked', 'locked', 'locked'])
    expect(stops[0].querySelector('svg[data-icon="flag"]')).not.toBeNull()
    expect(stops[1].querySelector('svg[viewBox="0 0 16 16"]')).not.toBeNull()
    expect(stops[2].querySelector('svg[data-icon="flag"], svg[data-icon="lock"], svg[viewBox="0 0 16 16"]')).toBeNull()
    for (const locked of stops.slice(3)) expect(locked.querySelector('svg[data-icon="lock"]')).not.toBeNull()
    // Each tile shows its world's own icon.
    expect(stops.map((s) => s.querySelector('svg[data-icon]:not([data-icon="flag"]):not([data-icon="lock"])')?.getAttribute('data-icon'))).toEqual([
      'island',
      'cave',
      'tree',
      'peak',
      'snow',
      'castle',
    ])
  })

  it('selects the current world by default, with its levels and one "Continue level N" button', () => {
    saveCleared(getLevelsByWorld(1).length + 2)
    renderMap()
    expect(tile(/Command Caves/)).toHaveAttribute('aria-pressed', 'true')
    expect(tile(/Penguin Island/)).toHaveAttribute('aria-pressed', 'false')

    const world = panel()
    expect(within(world).getByRole('heading', { name: 'Command Caves' })).toBeInTheDocument()
    expect(within(world).getByText('World 2 · 2 of 5 levels cleared')).toBeInTheDocument()
    const levels = getLevelsByWorld(2)
    expect(within(world).getByRole('link', { name: 'Continue level 3' })).toHaveAttribute('href', `/level/${levels[2].id}`)

    const rows = within(within(world).getByRole('list', { name: 'Levels of Command Caves' })).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual(
      levels.map((l, i) => `${i + 1}. ${l.title}${i < 2 ? 'Done' : i === 2 ? 'Next' : 'Locked'}`),
    )
    expect(rows.map((r) => r.querySelector('svg')?.getAttribute('data-icon'))).toEqual(['check', 'check', 'star', 'lock', 'lock'])
    // Done and Next levels are links, locked ones are not.
    expect(rows.map((r) => within(r).queryByRole('link')?.getAttribute('href') ?? null)).toEqual([
      `/level/${levels[0].id}`,
      `/level/${levels[1].id}`,
      `/level/${levels[2].id}`,
      null,
      null,
    ])
  })

  it('says "Start level 1" for a new player', () => {
    renderMap()
    expect(within(panel()).getByRole('heading', { name: 'Penguin Island' })).toBeInTheDocument()
    expect(within(panel()).getByRole('link', { name: 'Start level 1' })).toHaveAttribute('href', `/level/${LEVELS[0].id}`)
  })

  it('clicking a tile selects that world: Replay for a cleared one, Skip ahead as a plain link for a locked one', () => {
    saveCleared(getLevelsByWorld(1).length + 2)
    renderMap()

    fireEvent.click(tile(/Penguin Island/))
    expect(tile(/Penguin Island/)).toHaveAttribute('aria-pressed', 'true')
    expect(within(panel()).getByRole('heading', { name: 'Penguin Island' })).toBeInTheDocument()
    expect(within(panel()).getByRole('link', { name: 'Replay' })).toHaveAttribute('href', `/level/${LEVELS[0].id}`)

    fireEvent.click(tile(/File Forest/))
    expect(within(panel()).getByRole('heading', { name: 'File Forest' })).toBeInTheDocument()
    expect(within(panel()).getByRole('link', { name: 'Skip ahead to File Forest' })).toHaveAttribute('href', '/skip/3')
    expect(within(panel()).queryByRole('link', { name: /Continue|Start|Replay/ })).toBeNull()
    expect(within(panel()).getByText('Clear Command Caves to open this world.')).toBeInTheDocument()

    fireEvent.click(tile(/Process Peaks/))
    expect(within(panel()).getByText('World 4 · Coming soon')).toBeInTheDocument()
    expect(within(panel()).queryByRole('link')).toBeNull()
  })

  it('no longer has the old headline, buttons, stat boxes or world cards', () => {
    renderMap()
    expect(screen.queryByText('Learn Linux one level at a time.')).toBeNull()
    expect(screen.queryByText('levels cleared')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'World map' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Free play sandbox' })).toBeNull()
    expect(screen.queryByRole('img', { name: /your turn/i })).toBeNull()
  })

  it('has one yellow button at most, whatever is waiting for the player', () => {
    saveCleared(LEVELS.length)
    localStorage.setItem('plq.weakSpots', JSON.stringify({ version: 1, counts: { ls: 3, cd: 2, mkdir: 2 } }))
    renderMap()
    expect(screen.getByRole('heading', { name: 'Your certificate is ready' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Practice your weak spots' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start practice' })).toHaveAttribute('href', '/practice')
    expect(document.querySelectorAll('[class*="primary"]')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Replay' })).toBeInTheDocument()
  })
})
