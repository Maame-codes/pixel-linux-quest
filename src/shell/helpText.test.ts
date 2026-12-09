import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS, registry } from './commands'
import { BUILTINS } from './commands/type'
import { createShellState, runCommand } from './engine'
import { explainLine } from './explainLine'
import { explainMistake } from './explain'
import { helpText, summarySentence } from './helpText'
import { optionLabel, optionText } from './options'
import { dir, file, type ShellState } from './types'

const ALL = { commands: ALL_COMMANDS }

function start(): ShellState {
  return createShellState({
    seedFs: dir({
      etc: dir({ hostname: file('island') }),
      root: dir({}),
      var: dir({ log: dir({ syslog: file('quiet') }) }),
      home: dir({
        pip: dir({
          'notes.txt': file('one\ntwo\nthree'),
          'draft.txt': file('a draft'),
          'server.log': file(Array.from({ length: 12 }, (_, i) => `line ${i + 1}`).join('\n')),
          'script.sh': file('echo hi'),
          photos: dir({ 'beach.png': file('(a picture)') }),
          old_logs: dir({ 'a.log': file('a') }),
          'old-stuff': dir({}),
        }),
      }),
    }),
  })
}

const run = (line: string, state = start()) => runCommand(state, line, ALL)

describe('--help for every command', () => {
  for (const name of ALL_COMMANDS) {
    const cmd = registry[name]

    it(`${name}: has a usage line, a one-line description and help text`, () => {
      expect(cmd.usage, name).toBeTruthy()
      expect(cmd.usage!.split(' ')[0], name).toBe(name)
      expect(cmd.summary.length, name).toBeGreaterThan(5)
      expect(cmd.summary, name).not.toContain('\n')

      const text = helpText(cmd)
      const lines = text.split('\n')
      expect(lines[0]).toBe(`Usage: ${cmd.usage}`)
      expect(lines[1]).toBe(summarySentence(cmd))
      expect(lines[1]).toMatch(/^[A-Z].*\.$/)
    })

    it(`${name}: --help prints that text and changes nothing`, () => {
      const before = start()
      const result = run(`${name} --help`, before)
      expect(result.code).toBe(0)
      expect(result.stderr).toBe('')
      // bash's echo is the one exception: it prints the words --help.
      expect(result.stdout).toBe(cmd.noHelpOption ? '--help' : helpText(cmd))
      expect(result.state.fs).toEqual(before.fs)
      expect(result.state.cwd).toBe(before.cwd)
    })

    it(`${name}: help lists exactly the options the command documents`, () => {
      const text = helpText(cmd)
      const optionRows = text
        .split('\n')
        .filter((line) => /^ {2}\s*-/.test(line))
        .map((line) => line.trim().split(/\s{2,}/)[0])
      const documented = [
        ...(cmd.options ?? []).map(optionLabel),
        ...(cmd.noHelpOption ? [] : ['--help']),
        ...(cmd.expression ?? []).map((e) => `${e.word}${e.value ? ` ${e.value}` : ''}`),
      ]
      expect(optionRows).toEqual(documented)
      for (const o of cmd.options ?? []) expect(text, optionLabel(o)).toContain(optionText(o))
    })

    it(`${name}: every option in its help is accepted by the command`, () => {
      for (const o of cmd.options ?? []) {
        // A value for options that take one, then a file to work on.
        const forms = [o.short ? `-${o.short}${o.value ? ' 1' : ''}` : '', o.long ? `--${o.long}${o.value ? '=1' : ''}` : '']
        for (const form of forms.filter(Boolean)) {
          const operands = name === 'chmod' ? '600 notes.txt' : name === 'cp' || name === 'mv' ? 'notes.txt copy.txt' : 'notes.txt'
          const result = run(`${name} ${form} ${operands}`)
          expect(result.stderr, `${name} ${form}`).not.toMatch(/invalid option|unrecognized option|unknown option/)
        }
      }
    })

    it(`${name}: turns down an option that is not in its help`, () => {
      if (!cmd.options?.length || cmd.optionWord) return
      const result = run(`${name} --no-such-option notes.txt`)
      expect(result.code, name).not.toBe(0)
      expect(result.stderr, name).toMatch(/unrecognized option|invalid option/)
    })

    it(`${name}: has an example that works and uses only what Pip can explain`, () => {
      const { line, does } = cmd.example
      expect(line.split(' ')[0] === name || line.startsWith(`sudo `), name).toBe(true)
      expect(does, name).toMatch(/^[A-Z].*\.$/)
      expect(does.length, name).toBeLessThanOrEqual(90)

      const explained = explainLine(line)
      expect(explained.ok, line).toBe(true)
      if (explained.ok) {
        for (const part of explained.parts) expect(part.kind, `${line}: ${part.text}`).not.toBe('unknown')
      }
      const result = run(line)
      expect(result.code, `${line}: ${result.stderr}`).toBe(0)
      expect(result.stderr, line).toBe('')
    })
  }

  it('lays the text out like GNU help: usage, a sentence, then the options', () => {
    expect(helpText(registry.head)).toBe(
      [
        'Usage: head [-n N] FILE...',
        'Show the first lines of a file.',
        '',
        'Options:',
        ...registry.head.options!.map((o) => `  ${optionLabel(o).padEnd(22)} ${optionText(o)}`),
        `  ${'    --help'.padEnd(22)} show this help and stop`,
      ].join('\n'),
    )
    expect(helpText(registry.pwd)).toBe(
      ['Usage: pwd', 'Print the current directory.', '', 'Options:', `  ${'    --help'.padEnd(22)} show this help and stop`].join('\n'),
    )
    expect(helpText(registry.echo)).toBe('Usage: echo [text...]\nPrint a line of text.')
  })

  it("lists find's tests as well", () => {
    const text = helpText(registry.find)
    expect(text).toContain('Tests:')
    expect(text).toMatch(/-name PATTERN/)
    expect(text).toMatch(/-type/)
  })
})

describe('help NAME, as in bash', () => {
  it('shows the help text of a command built into the shell', () => {
    for (const name of BUILTINS) {
      const result = run(`help ${name}`)
      expect(result.code, name).toBe(0)
      expect(result.stdout, name).toBe(helpText(registry[name]))
    }
    // The way to read echo's help, since echo --help only prints the words.
    expect(run('help echo').stdout).toContain('Usage: echo [text...]')
  })

  it('does not know programs like ls, with the message bash gives', () => {
    const result = run('help ls')
    expect(result.code).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe("bash: help: no help topics match `ls'.  Try `help help' or `man -k ls' or `info ls'.")
  })

  it('Pip points to --help and man instead', () => {
    const before = start()
    const known = runCommand(before, 'help ls', ALL)
    expect(explainMistake('help ls', known, before, { unlocked: ALL_COMMANDS })).toBe(
      'help with a name only explains commands that are built into the shell, like cd and echo. ls is a program of its own: try ls --help or man ls.',
    )
    const unknown = runCommand(before, 'help blorp', ALL)
    expect(explainMistake('help blorp', unknown, before, { unlocked: ALL_COMMANDS })).toBe(
      'help with a name only explains commands that are built into the shell, like cd and echo. For other commands, add --help after the name, or read the manual with man.',
    )
  })

  it('still lists the commands you can use with no name', () => {
    const result = runCommand(start(), 'help', { commands: ['pwd', 'ls'] })
    expect(result.stdout).toContain('Commands you can use:')
    expect(result.stdout).toContain('pwd')
  })
})
