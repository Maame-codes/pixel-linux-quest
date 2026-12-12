import { describe, expect, it } from 'vitest'

import { defaultProgress } from '../../game/progress'
import { spellbook } from '../../game/spellbook'
import { complete } from '../complete'
import { availableCommands, createShellState, runCommand } from '../engine'
import { explainMistake } from '../explain'
import { explainLine } from '../explainLine'
import { helpText } from '../helpText'
import { dir, file, type ShellState } from '../types'
import { ALL_COMMANDS, registry } from './index'
import { PIP_MANUAL } from './manPip'
import { BUBBLE_WIDTH, pipSays, wrapText } from './pipsay'
import { SECRET_NAMES, secretOutput } from './secrets'

function start(): ShellState {
  return createShellState({
    seedFs: dir({ home: dir({ pip: dir({ 'notes.txt': file('hi'), photos: dir({}) }) }) }),
  })
}

/** Run a line in a level that has unlocked nothing, unless told otherwise. */
const run = (line: string, commands: string[] = [], sandbox = false) => runCommand(start(), line, { commands, sandbox })

/** What Pip says about a line that went wrong. */
function pipOn(line: string, unlocked: string[] = ['ls', 'pwd'], world: number | undefined = 2): string | null {
  const before = start()
  const result = runCommand(before, line, { commands: unlocked, sandbox: world === undefined })
  return explainMistake(line, result, before, { unlocked, world })
}

describe('pipsay', () => {
  it('prints Pip saying the text in a speech bubble made of text characters', () => {
    const result = run('pipsay hello')
    expect(result.code).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toBe(
      [
        ' .-------.',
        ' | hello |',
        " '-------'",
        '    \\',
        '     \\    _',
        "        ('v')",
        '       /(   )\\',
        '         ^ ^',
      ].join('\n'),
    )
  })

  it('says every word, in quotes or not', () => {
    expect(run('pipsay hello there').stdout).toContain(' | hello there |')
    expect(run('pipsay "hello   there"').stdout).toContain(' | hello there |')
  })

  it('wraps long text, and every row of the bubble is the same width', () => {
    const out = run('pipsay Linux runs on most web servers and on every one of the top supercomputers').stdout
    const bubble = out.split('\n').filter((l) => /^ [.|']/.test(l))
    expect(bubble.length).toBeGreaterThan(4)
    expect(new Set(bubble.map((l) => l.length)).size).toBe(1)
    for (const line of out.split('\n')) expect(line.length).toBeLessThanOrEqual(BUBBLE_WIDTH + 5)
  })

  it('cuts a word that is longer than a line', () => {
    expect(wrapText('a'.repeat(50), 22)).toEqual(['a'.repeat(22), 'a'.repeat(22), 'a'.repeat(6)])
    expect(wrapText('one two three', 7)).toEqual(['one two', 'three'])
    expect(wrapText('   ', 7)).toEqual([])
  })

  it('with nothing to say, Pip asks for some text and nothing fails', () => {
    const result = run('pipsay')
    expect(result.code).toBe(0)
    expect(result.stdout).toContain('Give me something to')
    expect(result.stdout).toContain('pipsay hello')
  })

  it('changes nothing', () => {
    const before = start()
    const result = runCommand(before, 'pipsay hello', { commands: [] })
    expect(result.state.fs).toEqual(before.fs)
    expect(result.state.cwd).toBe(before.cwd)
  })

  it('works in a level that has unlocked nothing and in the sandbox, and help lists it', () => {
    expect(run('pipsay hi').stdout).toContain('| hi |')
    expect(run('pipsay hi', ALL_COMMANDS, true).stdout).toContain('| hi |')
    expect(availableCommands([])).toContain('pipsay')
    expect(run('help').stdout).toMatch(/^ {2}pipsay\s+make Pip say something/m)
    expect(complete('pips', start(), availableCommands([])).matches).toEqual(['pipsay'])
  })

  it('says everywhere that it is not a standard Linux command', () => {
    const help = run('pipsay --help').stdout
    expect(help).toBe(helpText(registry.pipsay))
    expect(help).toContain('Usage: pipsay TEXT')
    expect(help).toContain("Pip's own command, not a standard Linux command")
    expect(run('man pipsay', ['man']).stdout).toContain('It is not a standard Linux command.')
    expect(run('type pipsay').stdout).toBe("pipsay is Pip's own command (not a standard Linux command)")
    const spell = spellbook(defaultProgress())[0].spells.find((s) => s.name === 'pipsay')
    expect(spell?.unlocked).toBe(true)
    expect(spell?.summary).toContain('not a standard Linux command')
    const explained = explainLine('pipsay hello')
    expect(explained.ok && explained.parts[0].explanation).toContain('not a standard Linux command')
  })

  it('draws the same thing from pipSays', () => {
    expect(run('pipsay hello').stdout).toBe(pipSays('hello'))
  })
})

describe('man pip', () => {
  it('shows a playful manual page about Pip', () => {
    const result = run('man pip', ['man'])
    expect(result.code).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toBe(PIP_MANUAL)
    for (const heading of ['NAME', 'SYNOPSIS', 'DESCRIPTION', 'SEE ALSO']) expect(result.stdout).toContain(heading)
    expect(result.stdout).toContain('pip - a small penguin who lives in this terminal')
    expect(result.stdout).toContain('pipsay')
  })

  it('says it is a joke, and what pip is on a real system', () => {
    expect(PIP_MANUAL).toContain('This page is a joke')
    expect(PIP_MANUAL).toContain('On a real Linux system, pip is the name of a tool that installs Python packages.')
    // True here as well: there is no pip command in this terminal.
    expect(run('pip', ALL_COMMANDS, true).stderr).toBe('bash: pip: command not found')
  })

  it('works in the sandbox and in a level that has not unlocked man', () => {
    expect(run('man pip', ALL_COMMANDS, true).stdout).toBe(PIP_MANUAL)
    expect(run('man pip').stdout).toBe(PIP_MANUAL)
    // Only this one page: the rest of man stays locked there.
    expect(run('man ls').stderr).toBe('bash: man: command not found')
    expect(run('man pip ls').stderr).toBe('bash: man: command not found')
  })

  it('leaves the other manual pages alone', () => {
    expect(run('man ls', ['man']).stdout).toContain('ls - ')
    expect(run('man blorp', ['man']).stderr).toBe('No manual entry for blorp')
  })

  it('has no em dash or en dash', () => {
    expect(PIP_MANUAL).not.toMatch(/[–—]/)
  })
})

describe('cowsay', () => {
  const HINT =
    "cowsay is a real program that can be installed on Linux, but it is not part of a default install, and Pip's terminal does not have it. Pip has pipsay instead: try pipsay hello."

  it('is not in the terminal, and the terminal says so the way bash does', () => {
    for (const sandbox of [false, true]) {
      const result = run('cowsay moo', sandbox ? ALL_COMMANDS : [], sandbox)
      expect(result.code).toBe(127)
      expect(result.stderr).toBe('bash: cowsay: command not found')
    }
    expect(ALL_COMMANDS).not.toContain('cowsay')
  })

  it('Pip says it is a real program you can install, and hints at pipsay', () => {
    expect(pipOn('cowsay moo')).toBe(HINT)
    expect(pipOn('cowsay')).toBe(HINT)
    expect(pipOn('cowsay moo', ALL_COMMANDS, undefined)).toBe(HINT)
  })

  it('the line Pip suggests works', () => {
    expect(run('pipsay hello').code).toBe(0)
  })
})

describe('the two secret commands', () => {
  it('are waddle and snack', () => {
    expect(SECRET_NAMES).toEqual(['waddle', 'snack'])
    expect(secretOutput('ls')).toBeNull()
    expect(secretOutput('constructor')).toBeNull()
  })

  it('waddle: Pip waddles across the screen', () => {
    const result = run('waddle')
    expect(result.code).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toBe(" ^ ^   ^ ^   ^ ^   ('v')\nPip waddles across the screen and back.\nYou found a secret!")
  })

  it('snack: Pip shares a fish', () => {
    const result = run('snack')
    expect(result.code).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toBe("  ><(((('>\nPip shares a fish from the snack machine in the Break Room.\nYou found a secret!")
  })

  for (const name of ['waddle', 'snack']) {
    it(`${name}: works in levels and in the sandbox, and changes nothing`, () => {
      const before = start()
      const inLevel = runCommand(before, name, { commands: ['ls'] })
      expect(inLevel.stdout).toBe(secretOutput(name))
      expect(inLevel.state.fs).toEqual(before.fs)
      expect(inLevel.state.cwd).toBe(before.cwd)
      expect(inLevel.event).toBeNull()
      expect(run(name, ALL_COMMANDS, true).stdout).toBe(secretOutput(name))
      expect(pipOn(name)).toBeNull()
    })

    it(`${name}: is not listed anywhere`, () => {
      expect(ALL_COMMANDS).not.toContain(name)
      expect(availableCommands(ALL_COMMANDS)).not.toContain(name)
      expect(run('help', ALL_COMMANDS).stdout).not.toContain(name)
      expect(spellbook(defaultProgress()).flatMap((g) => g.spells.map((s) => s.name))).not.toContain(name)
      expect(run(`type ${name}`).stderr).toBe(`bash: type: ${name}: not found`)
      expect(run(`man ${name}`, ['man']).stderr).toBe(`No manual entry for ${name}`)
      expect(complete(name.slice(0, 3), start(), availableCommands(ALL_COMMANDS)).matches).not.toContain(name)
      expect(run('pipsay --help').stdout).not.toContain(name)
    })
  }

  it('have no em dash or en dash', () => {
    for (const name of SECRET_NAMES) expect(secretOutput(name)).not.toMatch(/[–—]/)
  })
})
