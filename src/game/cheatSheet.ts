// Cheat sheets: one short page per released world, made to be printed. A
// sheet holds the commands that world teaches (each with the summary, usage
// and example from the command's own file, as the spellbook shows them) and
// the recap points of the world's levels. Nothing here is saved, and a sheet
// is the same for every player: it is a summary, so it shows a command
// whether the player has unlocked it or not.

import { taughtCommands } from '../content/levelCommands'
import { getLevelsByWorld, LEVELS } from '../content/levels'
import type { Level } from '../content/types'
import { WORLDS, type World } from '../content/worlds'
import { defaultProgress } from './progress'
import { spellbook, worldOfCommand, type Spell } from './spellbook'

export type SheetCommand = Pick<Spell, 'name' | 'summary' | 'usage' | 'example'>

export type SheetLevel = {
  level: Level
  /** The level's "You learned" points (inline markdown). */
  points: string[]
}

export type CheatSheet = {
  world: World
  /** The commands this world teaches, in the order its levels bring them in. */
  commands: SheetCommand[]
  /** The recap points of the world's levels, in play order. */
  levels: SheetLevel[]
}

/** The worlds that have a cheat sheet: every world with released levels. */
export function sheetWorlds(): World[] {
  return WORLDS.filter((world) => LEVELS.some((level) => level.world === world.num))
}

/** Every command a released level unlocks, in the order the levels bring them in. */
export function releasedCommands(): string[] {
  const names = new Set<string>()
  for (const level of LEVELS) {
    taughtCommands(level).forEach((name) => names.add(name))
  }
  return [...names]
}

/** The spellbook's text for every command, whatever the player has unlocked. */
function spells(): Map<string, Spell> {
  return new Map(
    spellbook(defaultProgress())
      .flatMap((group) => group.spells)
      .map((spell) => [spell.name, spell]),
  )
}

/** The cheat sheet of a world, or null for a world with no released levels. */
export function cheatSheet(num: number): CheatSheet | null {
  const world = sheetWorlds().find((w) => w.num === num)
  if (!world) return null
  const known = spells()
  const commands = releasedCommands()
    .filter((name) => worldOfCommand(name) === num)
    .map((name) => {
      const spell = known.get(name)
      if (!spell) throw new Error(`cheat sheet: no command called ${name}`)
      return { name, summary: spell.summary, usage: spell.usage, example: spell.example }
    })
  const levels = getLevelsByWorld(num).map((level) => ({ level, points: level.recap }))
  return { world, commands, levels }
}

/** The sheet for the world in an address like /cheatsheet/2: only a plain number counts. */
export function sheetFromParam(param: string | undefined): CheatSheet | null {
  return param !== undefined && /^\d+$/.test(param) ? cheatSheet(Number(param)) : null
}
