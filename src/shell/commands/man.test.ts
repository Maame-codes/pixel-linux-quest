import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS, createShellState, dir, runCommand } from '../index'
import { explainMistake } from '../explain'
import { SHELL_ONLY, whatisLine } from '../manPages'
import { registry } from './index'

// man, man -k and apropos. The messages are man-db's own (man-db 2.12, the
// version in Ubuntu 24.04): "No manual entry for NAME" (exit status 16),
// "What manual page do you want?" (1), "WORD: nothing appropriate." (16) and
// "apropos what?" (1). The pages themselves are short ones written for this
// terminal, so their text is not the text of the real pages.

const LEVEL = { commands: ['apropos', 'cd', 'history', 'ls', 'man', 'mkdir', 'pwd', 'echo'] }

function run(line: string, commands = LEVEL.commands) {
  const before = createShellState({ cwd: '/home/pip', seedFs: dir({ home: dir({ pip: dir({}) }) }) })
  const result = runCommand(before, line, { commands })
  return { ...result, pip: explainMistake(line, result, before, { unlocked: commands, world: 2 }) }
}

describe('man NAME', () => {
  it('shows a page with the sections of a real one', () => {
    const page = run('man ls').stdout
    for (const section of ['NAME', 'SYNOPSIS', 'DESCRIPTION', 'OPTIONS']) expect(page.split('\n')).toContain(section)
    expect(page).toContain('  ls - list what is here')
  })

  it('has no page for a command that lives only inside the shell', () => {
    for (const name of SHELL_ONLY) {
      const r = run(`man ${name}`)
      expect(r.stderr, name).toBe(`No manual entry for ${name}`)
      expect(r.code, name).toBe(16)
      expect(r.pip, name).toContain('built into the shell')
    }
  })

  it('has a page for pwd and echo, which are also program files', () => {
    expect(run('man pwd').code).toBe(0)
    expect(run('man echo').code).toBe(0)
  })

  it('says so when there is no such page, with exit status 16', () => {
    const r = run('man nosuchthing')
    expect(r.stderr).toBe('No manual entry for nosuchthing')
    expect(r.code).toBe(16)
    expect(r.pip).toContain('no manual page called nosuchthing')
  })

  it('asks which page, with exit status 1, when nothing is named', () => {
    const r = run('man')
    expect(r.stderr).toBe("What manual page do you want?\nFor example, try 'man man'.")
    expect(r.code).toBe(1)
    expect(r.pip).toBe('man needs the name of a command after it.')
  })

  it('its own page and help name the -k option and the keys of the pager', () => {
    expect(run('man man').stdout).toContain('-k, --apropos')
    expect(run('man man').stdout).toContain('/word searches')
    expect(run('man --help').stdout).toContain('Usage: man [-k] NAME')
  })
})

describe('man -k and apropos', () => {
  it('print one line for each page: the name, its section, then the description', () => {
    expect(run('man -k copy').stdout).toBe('cp (1)               - copy files and directories')
    expect(run('apropos copy').stdout).toBe(run('man -k copy').stdout)
    expect(whatisLine(registry.mkdir)).toBe('mkdir (1)            - make a directory')
  })

  it('search the names and the descriptions, in any case, and sort by name', () => {
    expect(run('apropos EMPTY').stdout.split('\n').map((l) => l.split(' ')[0])).toEqual(['rmdir', 'touch'])
    expect(run('apropos first').stdout).toBe('head (1)             - show the first lines of a file')
    expect(run('apropos mkd').stdout).toContain('mkdir (1)')
  })

  it('find the page of a command that this level has not unlocked, as a real system lists every page', () => {
    expect(LEVEL.commands).not.toContain('wc')
    expect(run('man -k count').stdout).toBe('wc (1)               - count lines, words and bytes')
  })

  it('never list a command that has no manual page', () => {
    const names = run('apropos e').stdout.split('\n').map((l) => l.split(' ')[0])
    for (const name of SHELL_ONLY) expect(names).not.toContain(name)
    expect(run('apropos directory').stdout).not.toMatch(/^cd /m)
  })

  it('say "nothing appropriate" with exit status 16 when no page matches', () => {
    for (const line of ['man -k teleport', 'apropos teleport']) {
      const r = run(line)
      expect(r.stderr, line).toBe('teleport: nothing appropriate.')
      expect(r.code, line).toBe(16)
      expect(r.pip, line).toContain('Try a simpler word')
    }
  })

  it('with several words, list a page that matches any of them, and report a word that matched nothing', () => {
    const r = run('apropos copy teleport first')
    expect(r.stdout.split('\n').map((l) => l.split(' ')[0])).toEqual(['cp', 'head'])
    expect(r.stderr).toBe('teleport: nothing appropriate.')
    expect(r.code).toBe(0)
  })

  it('ask for a word when none is given', () => {
    for (const line of ['apropos', 'man -k']) {
      expect(run(line).stderr, line).toBe('apropos what?')
      expect(run(line).code, line).toBe(1)
    }
  })

  it('every command with a page is in the index', () => {
    const names = run('apropos a e i o u', ALL_COMMANDS).stdout.split('\n').map((l) => l.split(' ')[0])
    for (const name of ALL_COMMANDS.filter((n) => !SHELL_ONLY.includes(n))) expect(names, name).toContain(name)
  })
})
