import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { LEVELS, getLevelsByWorld } from '../content/levels'
import { getTryWorld, TRY_SYSTEMS, TRY_WARNINGS, TRY_WORLDS } from '../content/tryIt'
import { WORLDS } from '../content/worlds'
import { routeOf } from '../pageViews'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

/** The commands a world's challenge levels unlock, with those of the worlds before it. */
function taughtUpTo(world: number): Set<string> {
  const names = new Set<string>()
  for (const level of LEVELS) {
    if (level.world <= world && level.test.kind === 'challenge') level.test.commands.forEach((c) => names.add(c))
  }
  return names
}

const allText = (world: (typeof TRY_WORLDS)[number]) =>
  [world.intro, ...world.warnings, ...world.mac, ...world.commands.flatMap((c) => [c.command, c.does, c.mac ?? ''])].join('\n')

beforeEach(() => {
  localStorage.clear()
})

describe('try it on a real computer: the content', () => {
  const released = WORLDS.filter((w) => getLevelsByWorld(w.num).length > 0).map((w) => w.num)

  it('has one page for every released world, and none for the others', () => {
    expect(TRY_WORLDS.map((entry) => entry.world)).toEqual(released)
    for (const num of released) expect(routeOf(`/try/${num}`), `/try/${num}`).toBe('/try/[world]')
  })

  it('gives every world a few commands, a warning and macOS notes', () => {
    for (const entry of TRY_WORLDS) {
      expect(entry.commands.length, `world ${entry.world}`).toBeGreaterThanOrEqual(3)
      expect(entry.warnings.length, `world ${entry.world}`).toBeGreaterThanOrEqual(1)
      expect(entry.mac.length, `world ${entry.world}`).toBeGreaterThanOrEqual(1)
      for (const item of entry.commands) expect(item.does.length, item.command).toBeGreaterThan(5)
    }
  })

  it('from World 2 on, only uses commands that world or an earlier one taught', () => {
    for (const entry of TRY_WORLDS.filter((e) => e.world >= 2)) {
      const taught = taughtUpTo(entry.world)
      for (const item of entry.commands) {
        const name = item.command.split(' ')[0]
        expect(taught.has(name), `world ${entry.world}: ${item.command}`).toBe(true)
      }
    }
  })

  it('never asks the reader to type anything dangerous', () => {
    for (const entry of TRY_WORLDS) {
      for (const { command } of entry.commands) {
        expect(command, command).not.toMatch(/\bsudo\b/)
        // No patterns, pipes, redirection or several commands on a line, outside quotes.
        expect(command.replace(/"[^"]*"/g, ''), command).not.toMatch(/[*;|&>]/)
        // rm only on a plain file name: no options, no folders, no patterns.
        if (/^rm\b/.test(command)) expect(command).toMatch(/^rm [a-z]+\.txt$/)
        // Nothing is made, moved, deleted or changed outside the practice folder.
        if (/^(rm|rmdir|mv|chmod|touch|mkdir)\b/.test(command)) expect(command, command).not.toMatch(/[/~]/)
      }
    }
  })

  it('every file a World 3 command deletes was made on the page first', () => {
    const made = new Set<string>()
    for (const { command } of getTryWorld(3)!.commands) {
      const words = command.split(' ')
      if (words[0] === 'cp' || words[0] === 'mv') made.add(words[words.length - 1])
      if (words[0] === 'mkdir' || words[0] === 'touch') made.add(words[1])
      if (words[0] === 'mv') made.delete(words[1])
      if (words[0] === 'rm' || words[0] === 'rmdir') {
        expect(made.has(words[1]), command).toBe(true)
        made.delete(words[1])
      }
    }
    // The page tidies up after itself.
    expect([...made]).toEqual([])
  })

  it('warns about rm, pasting and sudo on every page', () => {
    const warnings = TRY_WARNINGS.join('\n')
    expect(warnings).toMatch(/no recycle bin and no undo/)
    expect(warnings).toMatch(/Never paste a command you do not understand/)
    expect(warnings).toMatch(/Never use `sudo` with `rm`/)
  })

  it('covers Windows, macOS and Linux, and says where macOS differs', () => {
    expect(TRY_SYSTEMS.map((s) => s.name)).toEqual(['Windows', 'macOS', 'Linux'])
    expect(TRY_SYSTEMS[0].steps.join('\n')).toContain('`wsl --install`')
    expect(allText(getTryWorld(1)!)).toContain('`sw_vers`')
    expect(allText(getTryWorld(2)!)).toMatch(/zsh/)
    expect(allText(getTryWorld(3)!)).toMatch(/BSD/)
    expect(allText(getTryWorld(3)!)).toMatch(/GNU/)
  })
})

describe('the try it page', () => {
  it('shows the terminal steps, the commands, the warnings and the Mac notes of its world', () => {
    renderAt('/try/2')
    expect(screen.getByRole('heading', { level: 1, name: 'Try it on a real computer' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'First, open a terminal' })).toBeInTheDocument()
    for (const name of ['Windows', 'macOS', 'Linux']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeInTheDocument()
    }
    expect(screen.getByText('wsl --install')).toBeInTheDocument()

    const commands = screen.getByRole('region', { name: 'Safe commands from Command Caves' })
    const typed = within(commands)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('code')?.textContent)
    expect(typed).toEqual(getTryWorld(2)!.commands.map((c) => c.command))

    const careful = screen.getByRole('region', { name: 'Before you press Enter' })
    expect(within(careful).getAllByRole('listitem')).toHaveLength(TRY_WARNINGS.length + getTryWorld(2)!.warnings.length)
    expect(careful).toHaveTextContent('there is no recycle bin and no undo')
    expect(screen.getByRole('region', { name: 'Where a Mac is different' })).toHaveTextContent('zsh')
  })

  it('links to every world that has a page, and marks the one being read', () => {
    renderAt('/try/3')
    const links = within(screen.getByRole('navigation', { name: 'Choose a world' })).getAllByRole('link')
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['World 1: Penguin Island', '/try/1'],
      ['World 2: Command Caves', '/try/2'],
      ['World 3: File Forest', '/try/3'],
    ])
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, null, 'page'])
    expect(screen.getByRole('region', { name: 'Safe commands from File Forest' })).toBeInTheDocument()
  })

  it('says so kindly for a world that has no page', () => {
    for (const path of ['/try/4', '/try/0', '/try/banana', '/try/2x']) {
      const { unmount } = renderAt(path)
      expect(screen.getByText(/There is no page for that world yet/), path).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'First, open a terminal' })).not.toBeInTheDocument()
      expect(within(screen.getByRole('navigation', { name: 'Choose a world' })).getAllByRole('link')).toHaveLength(3)
      unmount()
    }
  })

  it('has one main button, back to the map', () => {
    renderAt('/try/1')
    expect(screen.getByRole('link', { name: 'Back to map' })).toHaveAttribute('href', '/map')
    expect(screen.getByRole('link', { name: 'Practise in the sandbox first' })).toHaveAttribute('href', '/sandbox')
  })
})
