// The command spellbook: every command Pip's terminal knows, filled in as
// the player unlocks them. A command the player cannot use in a level yet
// shows as ???, with a hint about where it unlocks.

import { taughtCommands } from '../content/levelCommands'
import { LEVELS } from '../content/levels'
import { ALL_COMMANDS, availableCommands, COMMAND_WORLDS, lookupCommand, WORLD_NAMES } from '../shell'
import { helpText, summarySentence } from '../shell/helpText'
import { unlockedCommands, type Progress } from './progress'

export type Spell = {
  name: string
  unlocked: boolean
  /** "List what is here." */
  summary: string
  usage: string
  example: { line: string; does: string }
  /** The full text of NAME --help (for echo: of help echo). */
  help: string
}

export type SpellGroup = {
  /** The world where these commands unlock, or null for the ones outside the worlds. */
  world: number | null
  title: string
  /** Shown on a locked command of this group. */
  lockedHint: string
  spells: Spell[]
}

/** Commands every terminal has from the start. */
const ALWAYS = availableCommands([])

/** The world whose levels first teach a command, or where it is due to unlock. */
export function worldOfCommand(name: string): number | null {
  const level = LEVELS.find((l) => taughtCommands(l).includes(name))
  return level?.world ?? COMMAND_WORLDS[name] ?? null
}

/** Every command in groups: always at hand, one group per world, then the sandbox-only ones. */
export function spellbook(progress: Progress): SpellGroup[] {
  const usable = new Set(availableCommands(unlockedCommands(progress)))
  const spellOf = (name: string): Spell => {
    const cmd = lookupCommand(name)
    if (!cmd) throw new Error(`spellbook: no command called ${name}`)
    return {
      name,
      unlocked: usable.has(name),
      summary: summarySentence(cmd),
      usage: cmd.usage ?? name,
      example: cmd.example,
      help: helpText(cmd),
    }
  }

  // Unlocked commands first, so the ??? cards sit together at the end of a group.
  const names = [...ALL_COMMANDS].sort((a, b) => Number(usable.has(b)) - Number(usable.has(a)) || a.localeCompare(b))
  const groups: SpellGroup[] = []
  const always = names.filter((n) => ALWAYS.includes(n))
  groups.push({ world: null, title: 'Always at hand', lockedHint: '', spells: always.map(spellOf) })

  const rest = names.filter((n) => !ALWAYS.includes(n))
  const worlds = [...new Set(rest.map(worldOfCommand).filter((w): w is number => w !== null))].sort((a, b) => a - b)
  for (const world of worlds) {
    const title = `World ${world}: ${(WORLD_NAMES[world] ?? '')}`
    const lockedHint = `Unlocks in World ${world}, ${WORLD_NAMES[world] ?? ''}.`
    groups.push({ world, title, lockedHint, spells: rest.filter((n) => worldOfCommand(n) === world).map(spellOf) })
  }

  const extras = rest.filter((n) => worldOfCommand(n) === null)
  if (extras.length > 0) {
    groups.push({
      world: null,
      title: 'Sandbox secrets',
      lockedHint: 'No level teaches this one. Go looking in the Break It sandbox.',
      spells: extras.map(spellOf),
    })
  }
  return groups
}

export function spellCount(groups: readonly SpellGroup[]): { unlocked: number; total: number } {
  const spells = groups.flatMap((g) => g.spells)
  return { unlocked: spells.filter((s) => s.unlocked).length, total: spells.length }
}
