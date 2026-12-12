import { describe, expect, it } from 'vitest'

import { createShellState, dir, file, runCommand } from '../index'
import { dirEscaped, lsQuoted } from './ls'

// How GNU ls (coreutils 9.4) prints names on a terminal. Its default there is
// the quoting style "shell-escape": a name the shell would not read as one
// plain word is printed in quotes, and the other names of that listing get a
// space in front so that the names still line up.

const ALL = { commands: ['ls', 'dir', 'mkdir', 'touch'] }

function start() {
  return createShellState({
    cwd: '/home/pip',
    seedFs: dir({
      home: dir({
        pip: dir({
          'notes.txt': file('x'),
          camp: dir({}),
          'trip plan': dir({ 'day one.txt': file('walk'), 'map.txt': file('map') }),
          plain: dir({ 'a.txt': file('a'), 'b.txt': file('b') }),
        }),
      }),
    }),
  })
}

const out = (line: string) => runCommand(start(), line, ALL).stdout

describe('lsQuoted', () => {
  it('leaves a plain name alone', () => {
    for (const name of ['notes.txt', 'my-camp', 'my_camp', '.hidden', 'a~', 'a#b', 'v1.2', 'x,y', 'a+b', 'a:b', 'a@b', '{a}']) {
      expect(lsQuoted(name), name).toBe(name)
    }
  })

  it('puts single quotes around a name the shell would read specially', () => {
    expect(lsQuoted('trip plan')).toBe("'trip plan'")
    for (const name of ['a*b', 'a?b', 'a$b', 'a&b', 'a;b', 'a(b', 'a|b', 'a<b', 'a>b', 'a=b', 'a!b', 'a[b', 'a^b', 'a`b', 'a"b', 'a\\b', '#start', '~start']) {
      expect(lsQuoted(name), name).toBe(`'${name}'`)
    }
  })

  it('uses double quotes for a name with a single quote in it', () => {
    expect(lsQuoted("pip's notes")).toBe('"pip\'s notes"')
  })
})

describe('ls with a name that has a space', () => {
  it('quotes it, and puts a space before the names that are not quoted', () => {
    expect(out('ls')).toBe(" camp   notes.txt   plain  'trip plan'")
  })

  it('does the same in the long listing', () => {
    const names = out('ls -l')!
      .split('\n')
      .slice(1)
      .map((l) => l.replace(/^.*\d\d:\d\d /, ''))
    expect(names).toEqual([' camp', ' notes.txt', ' plain', "'trip plan'"])
  })

  it('a listing with no such name is printed as before', () => {
    expect(out('ls plain')).toBe('a.txt  b.txt')
    expect(out('ls -l plain')).not.toContain("  a.txt")
  })

  it('each listing decides for itself, and a folder named in a header is quoted too', () => {
    expect(out("ls plain 'trip plan'")).toBe("plain:\na.txt  b.txt\n\n'trip plan':\n'day one.txt'   map.txt")
  })

  it('-1 prints one name on each line, quoted but with no space in front', () => {
    expect(out('ls -1')).toBe("camp\nnotes.txt\nplain\n'trip plan'")
  })
})

describe('dir', () => {
  it('escapes a space with a backslash, as ls -b does, and uses no quotes', () => {
    expect(dirEscaped('trip plan')).toBe('trip\\ plan')
    expect(out('dir')).toBe('camp  notes.txt  plain  trip\\ plan')
  })
})
