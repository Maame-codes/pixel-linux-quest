import { taughtCommands } from '../content/levelCommands'
import { describe, expect, it } from 'vitest'

import { LEVELS } from '../content/levels'
import { PRACTICE_TASKS } from '../content/practice'
import { countedPath, routeOf } from '../pageViews'
import { createShellState, runCommand } from '../shell'
import { DEFAULT_EMBED_TASK, embedCommands, embedTask, isEmbedPath, nextEmbedTask } from './embed'
import { isReturnPage } from './returnTo'

const worldOf = (command: string) => LEVELS.find((l) => taughtCommands(l).includes(command))?.world

describe('the embed address', () => {
  it('knows its own path', () => {
    expect(isEmbedPath('/embed')).toBe(true)
    expect(isEmbedPath('/embed/')).toBe(true)
    expect(isEmbedPath('/embedded')).toBe(false)
    expect(isEmbedPath('/map')).toBe(false)
    expect(isEmbedPath('/')).toBe(false)
  })

  it('is counted as the page /embed, without what follows the question mark', () => {
    expect(routeOf('/embed')).toBe('/embed')
    expect(countedPath('/embed/')).toBe('/embed')
  })

  it('is never the page Back to my quest returns to', () => {
    expect(isReturnPage('/embed')).toBe(false)
    expect(isReturnPage('/embed/')).toBe(false)
    expect(isReturnPage('/map')).toBe(true)
  })
})

describe('embedTask', () => {
  it('gives a simple World 2 task by default', () => {
    const task = embedTask('')
    expect(task.id).toBe(DEFAULT_EMBED_TASK)
    expect(worldOf(task.command)).toBe(2)
  })

  it('picks a task by its id', () => {
    expect(embedTask('?task=cd-2').id).toBe('cd-2')
    expect(embedTask('?task=CD-2').id).toBe('cd-2')
  })

  it('picks the first task for a command', () => {
    expect(embedTask('?command=mkdir').id).toBe('mkdir-1')
    expect(embedTask('?command=%20PWD').id).toBe('pwd-1')
  })

  it('lets the task id win over the command', () => {
    expect(embedTask('?command=pwd&task=ls-2').id).toBe('ls-2')
    expect(embedTask('?command=pwd&task=nope').id).toBe('pwd-1')
  })

  it('falls back to the default for anything unknown', () => {
    for (const search of ['?task=nope', '?command=sudo', '?task=', '?command=', '?x=1', '?task=<script>', '?%']) {
      expect(embedTask(search).id, search).toBe(DEFAULT_EMBED_TASK)
    }
  })
})

describe('embedCommands', () => {
  it('gives a World 2 task the World 2 commands and nothing later', () => {
    const commands = embedCommands(embedTask('?command=ls'))
    expect(commands).toEqual(expect.arrayContaining(['pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat']))
    for (const later of ['rm', 'cp', 'mv', 'chmod', 'find']) expect(commands).not.toContain(later)
  })

  it('gives a World 3 task the commands of Worlds 2 and 3', () => {
    const commands = embedCommands(embedTask('?command=cp'))
    expect(commands).toEqual(expect.arrayContaining(['ls', 'cd', 'cp', 'mv', 'rm']))
  })

  for (const task of PRACTICE_TASKS) {
    it(`"${task.id}" can be solved with the commands the embed gives it`, () => {
      const commands = embedCommands(task)
      expect(commands).toContain(task.command)
      let state = createShellState({ seedFs: task.seedFs(), cwd: task.startDir })
      for (const line of task.preRun ?? []) state = runCommand(state, line, { commands }).state
      const result = runCommand(state, task.answer, { commands })
      expect(result.code, `${task.answer}: ${result.stderr}`).toBe(0)
      expect(task.check(result.state, result)).toBe(true)
    })
  }
})

describe('nextEmbedTask', () => {
  it('goes round the tasks for the same command', () => {
    const first = embedTask('?task=cd-1')
    const second = nextEmbedTask(first)
    expect(second?.id).toBe('cd-2')
    const third = second && nextEmbedTask(second)
    expect(third?.id).toBe('cd-3')
    expect(third && nextEmbedTask(third)?.id).toBe('cd-1')
  })

  it('has another task for every command in the pool', () => {
    for (const task of PRACTICE_TASKS) {
      const next = nextEmbedTask(task)
      expect(next?.command, task.id).toBe(task.command)
      expect(next?.id).not.toBe(task.id)
    }
  })

  it('gives nothing when the command has one task', () => {
    const only = PRACTICE_TASKS.filter((t) => t.id === 'pwd-1')
    expect(nextEmbedTask(only[0], only)).toBeNull()
  })
})
