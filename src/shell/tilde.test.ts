import { describe, expect, it } from 'vitest'

import { createShellState, dir, file, runCommand } from './index'

// Tilde expansion, checked against bash 5.2 on Ubuntu 24.04: the shell swaps
// an unquoted ~ at the start of a word for the home folder before the command
// runs, so the command never sees the tilde.

const ALL = { commands: ['cat', 'cd', 'echo', 'ls', 'pwd'] }

function start(cwd = '/srv/data') {
  return createShellState({
    cwd,
    seedFs: dir({
      home: dir({ pip: dir({ 'notes.txt': file('a note'), cave: dir({ 'crystal.txt': file('it glows') }) }) }),
      srv: dir({ data: dir({}) }),
    }),
  })
}

const run = (line: string, cwd?: string) => runCommand(start(cwd), line, ALL)

describe('tilde expansion', () => {
  it('echo prints the path of the home folder, not the tilde', () => {
    expect(run('echo ~').stdout).toBe('/home/pip')
    expect(run('echo ~/cave').stdout).toBe('/home/pip/cave')
    expect(run('echo ~ ~/cave').stdout).toBe('/home/pip /home/pip/cave')
  })

  it('a quoted or escaped tilde stays a tilde', () => {
    expect(run("echo '~'").stdout).toBe('~')
    expect(run('echo "~"').stdout).toBe('~')
    expect(run('echo \\~').stdout).toBe('~')
    expect(run('echo "~/cave"').stdout).toBe('~/cave')
  })

  it('a tilde that does not start the word stays as typed', () => {
    expect(run('echo a~').stdout).toBe('a~')
    expect(run('echo a/~/b').stdout).toBe('a/~/b')
  })

  it('reaches into the home folder from anywhere', () => {
    expect(run('cat ~/notes.txt').stdout).toBe('a note')
    expect(run('ls ~/cave').stdout).toBe('crystal.txt')
    expect(run('cd ~/cave').state.cwd).toBe('/home/pip/cave')
    expect(run('cd ~').state.cwd).toBe('/home/pip')
  })

  it('an error names the full path, because the command was given the full path', () => {
    const cat = run('cat ~/nope.txt')
    expect(cat.code).toBe(1)
    expect(cat.stderr).toBe('cat: /home/pip/nope.txt: No such file or directory')
    const ls = run('ls ~/nope')
    expect(ls.code).toBe(2)
    expect(ls.stderr).toBe("ls: cannot access '/home/pip/nope': No such file or directory")
    const cd = run('cd ~/nope')
    expect(cd.code).toBe(1)
    expect(cd.stderr).toBe('bash: cd: /home/pip/nope: No such file or directory')
  })

  it('works together with a pattern', () => {
    expect(run('echo ~/*.txt').stdout).toBe('/home/pip/notes.txt')
  })
})
