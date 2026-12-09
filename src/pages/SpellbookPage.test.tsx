import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { reloadSettings } from '../arcade/settings'
import { LEVELS } from '../content/levels'
import { defaultProgress, type Progress } from '../game/progress'
import { spellbook, spellCount, worldOfCommand } from '../game/spellbook'
import { ALL_COMMANDS, lookupCommand } from '../shell'
import { helpText } from '../shell/helpText'

const done = (ids: string[]): Progress => ({ ...defaultProgress(), completed: Object.fromEntries(ids.map((id) => [id, true])) })
const ALL_DONE = done(LEVELS.map((l) => l.id))
const W1 = LEVELS.filter((l) => l.world === 1).map((l) => l.id)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  reloadSettings()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('spellbook model', () => {
  it('holds every registered command exactly once', () => {
    const names = spellbook(defaultProgress()).flatMap((g) => g.spells.map((s) => s.name))
    expect([...names].sort()).toEqual([...ALL_COMMANDS].sort())
  })

  it('starts with only the always-on commands unlocked', () => {
    const groups = spellbook(defaultProgress())
    expect(groups[0].title).toBe('Always at hand')
    expect(groups[0].spells.map((s) => s.name)).toEqual(['clear', 'explain', 'help', 'pipsay', 'type'])
    expect(groups[0].spells.every((s) => s.unlocked)).toBe(true)
    expect(groups.slice(1).flatMap((g) => g.spells).every((s) => !s.unlocked)).toBe(true)
    expect(spellCount(groups)).toEqual({ unlocked: 5, total: ALL_COMMANDS.length })
  })

  it('unlocks the commands of a level once that level can be played', () => {
    const groups = spellbook(done(W1))
    const spells = groups.flatMap((g) => g.spells)
    const first = LEVELS.find((l) => l.world === 2 && l.level === 1)!
    if (first.test.kind !== 'challenge') throw new Error('expected a challenge')
    for (const name of first.test.commands) expect(spells.find((s) => s.name === name)?.unlocked, name).toBe(true)
    expect(spells.find((s) => s.name === 'rm')?.unlocked).toBe(false)
  })

  it('groups commands by the world that teaches them, with a hint for locked ones', () => {
    const groups = spellbook(defaultProgress())
    const world3 = groups.find((g) => g.world === 3)!
    expect(world3.title).toBe('World 3: File Forest')
    expect(world3.lockedHint).toBe('Unlocks in World 3, File Forest.')
    expect(world3.spells.map((s) => s.name)).toContain('chmod')
    expect(worldOfCommand('ls')).toBe(2)
    expect(worldOfCommand('sudo')).toBe(6)
    for (const group of groups.slice(1)) expect(group.lockedHint, group.title).toMatch(/\.$/)
  })

  it("takes each spell's text from the command itself", () => {
    for (const spell of spellbook(ALL_DONE).flatMap((g) => g.spells)) {
      const cmd = lookupCommand(spell.name)!
      expect(spell.usage).toBe(cmd.usage)
      expect(spell.example).toBe(cmd.example)
      expect(spell.help).toBe(helpText(cmd))
      expect(spell.summary).toMatch(/^[A-Z].*\.$/)
    }
  })
})

describe('spellbook page', () => {
  it('shows unlocked commands in full and locked ones as ???', () => {
    renderAt('/spellbook')
    expect(screen.getByRole('heading', { level: 1, name: 'Command spellbook' })).toBeInTheDocument()
    expect(screen.getByText(`5 / ${ALL_COMMANDS.length} commands`)).toBeInTheDocument()

    const always = screen.getByRole('region', { name: 'Always at hand' })
    expect(within(always).getByRole('heading', { level: 3, name: 'clear' })).toBeInTheDocument()
    expect(within(always).getByText('Clear the terminal screen.')).toBeInTheDocument()
    expect(within(always).getByText('help [NAME]')).toBeInTheDocument()
    expect(within(always).getByText('Says whether cd is built into the shell or a program file.')).toBeInTheDocument()

    const world3 = screen.getByRole('region', { name: 'World 3: File Forest' })
    expect(within(world3).queryByRole('heading', { level: 3, name: 'chmod' })).toBeNull()
    expect(within(world3).queryByText(/chmod/)).toBeNull()
    expect(within(world3).getAllByText('???').length).toBeGreaterThan(0)
    expect(within(world3).getAllByText('Unlocks in World 3, File Forest.').length).toBeGreaterThan(0)
    expect(screen.getAllByText('???')).toHaveLength(ALL_COMMANDS.length - 5)
  })

  it('fills in as levels are unlocked', () => {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({ version: 1, completed: Object.fromEntries(LEVELS.map((l) => [l.id, true])), introSeen: true }),
    )
    renderAt('/spellbook')
    const world3 = screen.getByRole('region', { name: 'World 3: File Forest' })
    expect(within(world3).getByRole('heading', { level: 3, name: 'chmod' })).toBeInTheDocument()
    expect(within(world3).getByText('chmod u+x script.sh')).toBeInTheDocument()
    expect(within(world3).getByText('Lets the owner of script.sh run it.')).toBeInTheDocument()
    expect(within(world3).queryByText('???')).toBeNull()
  })

  it('has a print button, and is linked from the map', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    renderAt('/map')
    fireEvent.click(screen.getByRole('button', { name: 'Tools' }))
    fireEvent.click(screen.getByRole('link', { name: 'Spellbook' }))
    fireEvent.click(screen.getByRole('button', { name: 'Print my spellbook' }))
    expect(print).toHaveBeenCalledTimes(1)
  })
})
