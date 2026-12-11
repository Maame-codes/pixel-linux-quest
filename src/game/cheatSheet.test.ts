import { taughtCommands } from '../content/levelCommands'
import { describe, expect, it } from 'vitest'

import { getLevelsByWorld, LEVELS } from '../content/levels'
import { WORLDS } from '../content/worlds'
import { lookupCommand } from '../shell'
import { summarySentence } from '../shell/helpText'
import { cheatSheet, releasedCommands, sheetFromParam, sheetWorlds, type CheatSheet } from './cheatSheet'
import { worldOfCommand } from './spellbook'

const sheets = (): CheatSheet[] => sheetWorlds().flatMap((world) => cheatSheet(world.num) ?? [])

describe('cheat sheets', () => {
  it('has one sheet for every world with released levels, and none for the others', () => {
    for (const world of WORLDS) {
      const released = LEVELS.some((level) => level.world === world.num)
      expect(cheatSheet(world.num) !== null, `World ${world.num}`).toBe(released)
    }
    expect(sheetWorlds().length).toBeGreaterThan(0)
    expect(sheets().map((s) => s.world.num)).toEqual(sheetWorlds().map((w) => w.num))
  })

  it('never lists a command that another world teaches', () => {
    for (const sheet of sheets()) {
      for (const command of sheet.commands) {
        expect(worldOfCommand(command.name), `${command.name} on the World ${sheet.world.num} sheet`).toBe(
          sheet.world.num,
        )
        // The world's own levels really unlock it, and no earlier level does.
        const firstLevel = LEVELS.find((level) => taughtCommands(level).includes(command.name))
        expect(firstLevel?.world, `${command.name} is first unlocked in World ${sheet.world.num}`).toBe(
          sheet.world.num,
        )
      }
    }
  })

  it('lists every command the released levels unlock exactly once across all sheets', () => {
    const listed = sheets().flatMap((sheet) => sheet.commands.map((c) => c.name))
    expect(new Set(listed).size).toBe(listed.length)
    const unlocked = new Set<string>()
    for (const level of LEVELS) {
      if (level.test.kind === 'challenge') level.test.commands.forEach((name) => unlocked.add(name))
    }
    expect(unlocked.size).toBeGreaterThan(0)
    expect([...listed].sort()).toEqual([...unlocked].sort())
    expect([...releasedCommands()].sort()).toEqual([...unlocked].sort())
  })

  it("takes each command's text from the command's own file", () => {
    for (const sheet of sheets()) {
      for (const command of sheet.commands) {
        const cmd = lookupCommand(command.name)
        expect(cmd, command.name).toBeDefined()
        if (!cmd) continue
        expect(command.summary).toBe(summarySentence(cmd))
        expect(command.usage).toBe(cmd.usage ?? cmd.name)
        expect(command.example).toEqual(cmd.example)
      }
    }
  })

  it('World 1 teaches one command, uname, and keeps cat and ls for World 2', () => {
    const sheet = cheatSheet(1)
    expect(sheet).not.toBeNull()
    expect(sheet?.commands.map((c) => c.name)).toEqual(['uname'])
    expect(cheatSheet(2)?.commands.map((c) => c.name)).toEqual(expect.arrayContaining(['cat', 'ls']))
    expect(sheet?.levels.length).toBeGreaterThan(0)
  })

  it("holds the recap points of the world's levels, in play order", () => {
    for (const sheet of sheets()) {
      const levels = getLevelsByWorld(sheet.world.num)
      expect(sheet.levels.map((entry) => entry.level.id)).toEqual(levels.map((level) => level.id))
      for (const entry of sheet.levels) {
        expect(entry.points).toEqual(entry.level.recap)
        expect(entry.points.length).toBeGreaterThan(0)
      }
    }
  })

  it('teaches the first commands in World 2 and the file commands in World 3', () => {
    const names = (world: number) => cheatSheet(world)?.commands.map((c) => c.name) ?? []
    expect(names(2)).toEqual(expect.arrayContaining(['pwd', 'ls', 'cd', 'mkdir']))
    expect(names(3)).toEqual(expect.arrayContaining(['cp', 'mv', 'rm', 'chmod']))
    expect(names(3)).not.toContain('ls')
    expect(names(2)).not.toContain('rm')
  })

  it('reads the world from the address, and only a plain number counts', () => {
    expect(sheetFromParam('2')?.world.num).toBe(2)
    for (const param of [undefined, '', 'banana', '2x', '-1', '1.5', '0', '99']) {
      expect(sheetFromParam(param), String(param)).toBeNull()
    }
  })
})
