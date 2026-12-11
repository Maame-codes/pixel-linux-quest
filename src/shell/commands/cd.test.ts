import { describe, expect, it } from 'vitest'

import { createShellState, runCommand } from '../engine'
import { explainMistake } from '../explain'
import { explainLine } from '../explainLine'
import { dir, file } from '../types'

// cd -, as bash does it: cd "$OLDPWD", then print where that is.

const OPTS = { commands: ['cd', 'pwd', 'ls'] }

function start() {
  return createShellState({
    seedFs: dir({
      home: dir({ pip: dir({ cave: dir({ tunnel: dir({}) }), lake: dir({}), 'readme.txt': file('hi') }) }),
    }),
  })
}

function run(lines: string[]) {
  let state = start()
  let last = runCommand(state, 'pwd', OPTS)
  for (const line of lines) {
    last = runCommand(state, line, OPTS)
    state = last.state
  }
  return last
}

describe('cd -', () => {
  it('goes back to the directory before this one and prints its full path', () => {
    const back = run(['cd cave/tunnel', 'cd ../../lake', 'cd -'])
    expect(back.code).toBe(0)
    expect(back.stdout).toBe('/home/pip/cave/tunnel')
    expect(back.state.cwd).toBe('/home/pip/cave/tunnel')
  })

  it('used twice, swaps between the same two directories', () => {
    const twice = run(['cd cave', 'cd -', 'cd -'])
    expect(twice.stdout).toBe('/home/pip/cave')
    expect(twice.state.cwd).toBe('/home/pip/cave')
  })

  it('a plain cd prints nothing, and a failed cd is not remembered', () => {
    expect(run(['cd cave']).stdout).toBe('')
    const back = run(['cd cave', 'cd lake', 'cd -'])
    // cd lake failed inside cave, so "before" is still home.
    expect(back.stdout).toBe('/home/pip')
  })

  it('says OLDPWD not set when there is nowhere to go back to, as bash does', () => {
    const none = run(['cd -'])
    expect(none.code).toBe(1)
    expect(none.stderr).toBe('bash: cd: OLDPWD not set')
    expect(none.state.cwd).toBe('/home/pip')
    const before = start()
    const result = runCommand(before, 'cd -', OPTS)
    expect(explainMistake('cd -', result, before, { unlocked: OPTS.commands, world: 2 })).toContain('nowhere to go back to')
  })

  it('is explained as the way back, not as a folder called -', () => {
    const explained = explainLine('cd -')
    expect(explained.ok && explained.parts.at(-1)?.explanation).toBe('Goes back to the directory you were in before, and prints its name.')
  })
})

describe('the errors of cd, as bash prints them', () => {
  it('a name with the wrong capital letter, a folder that is not here, and a file', () => {
    expect(run(['cd Cave']).stderr).toBe('bash: cd: Cave: No such file or directory')
    expect(run(['cd tunnel']).stderr).toBe('bash: cd: tunnel: No such file or directory')
    expect(run(['cd readme.txt']).stderr).toBe('bash: cd: readme.txt: Not a directory')
    expect(run(['cd readme.txt']).code).toBe(1)
  })
})
