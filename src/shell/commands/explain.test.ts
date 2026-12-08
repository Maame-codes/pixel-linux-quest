import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS, registry } from './index'
import { createShellState, runCommand } from '../engine'
import { explainLine } from '../explainLine'
import { helpText } from '../helpText'
import { optionText } from '../options'
import { dir, file, type ShellState } from '../types'
import { formatExplanation, lineToExplain } from './explain'

function start(): ShellState {
  return createShellState({
    seedFs: dir({
      etc: dir({ hostname: file('island') }),
      home: dir({ pip: dir({ 'notes.txt': file('hi'), 'a.log': file('a'), photos: dir({}) }) }),
    }),
  })
}

/** Run a line in a level that has unlocked nothing: explain is always there. */
const run = (line: string, commands: string[] = []) => runCommand(start(), line, { commands })

/** The printed explanation as [part, lines under it] pairs. */
function printed(stdout: string): { head: string; body: string[] }[] {
  const parts: { head: string; body: string[] }[] = []
  for (const line of stdout.split('\n')) {
    if (line.startsWith('    ')) parts[parts.length - 1].body.push(line.trim())
    else parts.push({ head: line, body: [] })
  }
  return parts
}

describe('explain in the terminal', () => {
  it('explains the command, each bunched option and each argument of ls -la', () => {
    const result = run('explain ls -la /etc')
    expect(result.code).toBe(0)
    expect(result.stderr).toBe('')
    const parts = printed(result.stdout)
    expect(parts.map((p) => p.head)).toEqual(['ls  (command)', '-l  (option)', '-a  (option)', '/etc  (argument)'])
    expect(parts[0].body[0]).toBe('List what is here.')
    const option = (letter: string) => registry.ls.options!.find((o) => o.short === letter)!
    expect(parts[1].body[0].toLowerCase()).toContain(optionText(option('l')).toLowerCase().replace(/\.$/, ''))
    expect(parts[2].body[0].toLowerCase()).toContain(optionText(option('a')).toLowerCase().replace(/\.$/, ''))
    expect(parts[3].body[0]).toMatch(/list/i)
  })

  it('prints exactly what the Explain a Command page shows', () => {
    for (const line of ['ls -la', 'cp -rv photos backup', 'tail -n 5 notes.txt', 'chmod u+x script.sh', "find . -name '*.log'"]) {
      expect(run(`explain ${line}`).stdout, line).toBe(formatExplanation(explainLine(line)))
    }
  })

  it('explains long options and options with a value', () => {
    const parts = printed(run('explain head --lines=3 notes.txt').stdout)
    expect(parts[1].head).toBe('--lines=3  (option)')
    expect(parts[1].body[0]).toMatch(/3/)
    expect(printed(run('explain head -n 3 notes.txt').stdout)[1].head).toBe('-n 3  (option)')
  })

  it('works for every command the engine implements, with the same options as --help', () => {
    for (const name of ALL_COMMANDS) {
      const cmd = registry[name]
      const parts = printed(run(`explain ${name}`).stdout)
      expect(parts[0].head, name).toBe(`${name}  (${name === 'sudo' ? 'sudo' : 'command'})`)
      for (const o of cmd.options ?? []) {
        if (!o.short || o.value) continue
        const out = printed(run(`explain ${name} -${o.short}`).stdout)
        expect(out[1].head, `${name} -${o.short}`).toBe(`-${o.short}  (option)`)
        // The same words as in the command's help text.
        expect(helpText(cmd), `${name} -${o.short}`).toContain(optionText(o))
      }
    }
  })

  it('says so when it does not know an option, and still explains the rest', () => {
    const parts = printed(run('explain ls -lz notes.txt').stdout)
    expect(parts.map((p) => p.head)).toEqual(['ls  (command)', '-l  (option)', '-z  (unknown)', 'notes.txt  (argument)'])
    expect(parts[2].body[0]).toBe("Pip doesn't know the option -z for ls yet.")
    expect(printed(run('explain ls --colour').stdout)[1]).toEqual({
      head: '--colour  (unknown)',
      body: ["Pip doesn't know the option --colour for ls yet."],
    })
  })

  it('says so when it does not know the command, instead of guessing', () => {
    const parts = printed(run('explain grep -i error app.log').stdout)
    expect(parts[0]).toEqual({ head: 'grep  (unknown)', body: ["Pip doesn't know the command grep yet."] })
    expect(parts[1].head).toBe('-i error app.log  (unknown)')
    expect(parts[1].body[0]).toBe("Without knowing the command, Pip can't say what these words do.")
  })

  it('runs nothing: files, folders and the current folder stay as they were', () => {
    const before = start()
    for (const line of ['explain rm -rf photos', 'explain touch new.txt', 'explain cd /etc', 'explain mkdir den']) {
      const result = runCommand(before, line, { commands: ALL_COMMANDS })
      expect(result.state.fs, line).toEqual(before.fs)
      expect(result.state.cwd, line).toBe(before.cwd)
      expect(result.event, line).toBeNull()
    }
  })

  it('reads the line as typed: quotes, patterns and pipes are explained, not acted on', () => {
    // The * is not swapped for a.log before explain sees it.
    const pattern = run('explain ls *.log').stdout
    expect(pattern).toContain('*.log  (argument)')
    expect(pattern).toMatch(/pattern/)
    expect(run("explain find . -name '*.log'").stdout).toContain("'*.log'")
    const piped = printed(run('explain ls | wc -l').stdout)
    expect(piped[piped.length - 1].head).toBe('| wc -l  (shell operator)')
    const open = run("explain cat 'notes")
    expect(open.code).toBe(0)
    expect(open.stdout).toMatch(/quote mark is opened but never closed/)
  })

  it('explains dangerous commands safely, in a level and in the sandbox', () => {
    for (const sandbox of [false, true]) {
      const result = runCommand(start(), 'explain sudo rm -rf --no-preserve-root /', { commands: ALL_COMMANDS, sandbox })
      expect(result.event).toBeNull()
      expect(result.stdout).toContain('sudo  (sudo)')
      expect(result.stdout).toContain('rm  (command)')
      expect(result.state.fs).toEqual(start().fs)
    }
  })

  it('is always available, like help, and help lists it', () => {
    expect(run('explain pwd').code).toBe(0)
    const help = run('help').stdout
    expect(help).toMatch(/^ {2}explain\s+explain a command line/m)
    expect(help).toContain('Put explain in front of a command line and Pip says what each part does.')
  })

  it('makes clear, everywhere, that it is not a standard Linux command', () => {
    const help = run('explain --help').stdout
    expect(help).toBe(helpText(registry.explain))
    expect(help).toContain('Usage: explain COMMAND [WORD]...')
    expect(help).toContain("Pip's helper, not a real Linux command")
    expect(run('man explain', ['man']).stdout).toContain('A real Linux system has no explain command')
    expect(run('type explain').stdout).toBe("explain is a helper in Pip's terminal (real Linux has no explain command)")
    const self = printed(run('explain explain ls').stdout)
    expect(self[0].head).toBe('explain  (command)')
    expect(self[0].body).toContain("explain is Pip's own helper. A real Linux system has no explain command.")
    expect(self[1].head).toBe('ls  (command)')
  })

  it('with nothing to explain, says what is missing', () => {
    const result = run('explain')
    expect(result.code).toBe(1)
    expect(result.stderr).toBe("explain: missing command to explain\nTry 'explain --help' for more information.")
  })

  it('finds the line after the word explain', () => {
    expect(lineToExplain('explain ls -la')).toBe('ls -la')
    expect(lineToExplain('sudo explain  ls')).toBe('ls')
    expect(lineToExplain('explain')).toBe('')
    expect(lineToExplain('explain explain ls')).toBe('explain ls')
  })
})
