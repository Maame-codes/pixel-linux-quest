import { describe, expect, it } from 'vitest'

import {
  finalGhostFrame,
  GHOST_COMMAND,
  ghostFrame,
  ghostOutput,
  ghostPrompt,
  ghostSummary,
  ghostTimes,
  LETTER_MS,
  NUDGE_CAPITALS,
  NUDGE_EXTRA,
  NUDGE_OTHER,
  START_DELAY_MS,
  visitorReply,
} from './ghostPlayer'

describe('the ghost player', () => {
  it('starts with an empty prompt', () => {
    expect(ghostFrame(0)).toEqual({ typed: '', output: [], invite: false, done: false })
    expect(ghostFrame(START_DELAY_MS - 1).typed).toBe('')
  })

  it('types the command one letter at a time', () => {
    for (let i = 0; i < GHOST_COMMAND.length; i++) {
      const frame = ghostFrame(START_DELAY_MS + i * LETTER_MS)
      expect(frame.typed).toBe(GHOST_COMMAND.slice(0, i + 1))
      expect(frame.output).toEqual([])
    }
  })

  it('never types fewer letters as time goes on', () => {
    let last = 0
    for (let t = 0; t <= ghostTimes().end; t += 10) {
      const length = ghostFrame(t).typed.length
      expect(length).toBeGreaterThanOrEqual(last)
      last = length
    }
    expect(last).toBe(GHOST_COMMAND.length)
  })

  it('shows the output after the whole command, then the invitation', () => {
    const { output, end } = ghostTimes()
    expect(ghostFrame(output - 1)).toEqual({ typed: GHOST_COMMAND, output: [], invite: false, done: false })
    expect(ghostFrame(output)).toEqual({ typed: GHOST_COMMAND, output: ['pip'], invite: false, done: false })
    expect(ghostFrame(end - 1).invite).toBe(false)
    expect(ghostFrame(end)).toEqual({ typed: GHOST_COMMAND, output: ['pip'], invite: true, done: true })
  })

  it('is over in a few seconds', () => {
    expect(ghostTimes().end).toBeLessThan(5000)
  })

  it('has a still result for reduced motion, and for any odd time', () => {
    const still = { typed: GHOST_COMMAND, output: ['pip'], invite: true, done: true }
    expect(finalGhostFrame()).toEqual(still)
    expect(ghostFrame(60_000)).toEqual(still)
    expect(ghostFrame(Number.NaN)).toEqual(still)
    expect(ghostFrame(-50).typed).toBe('')
  })

  it('takes its prompt and output from the shell engine', () => {
    expect(ghostPrompt()).toMatch(/^pip@[a-z-]+:~\$$/)
    expect(ghostOutput()).toEqual(['pip'])
    expect(ghostSummary()).toContain('typed whoami and the terminal answered pip')
  })
})

describe('what the visitor types', () => {
  it('runs ls in the shell engine', () => {
    const reply = visitorReply('  ls ')
    expect(reply).toEqual({ kind: 'listed', input: 'ls', output: ['hello.txt  map.txt  quests  snacks'] })
  })

  it('says nothing for an empty line', () => {
    expect(visitorReply('   ')).toEqual({ kind: 'empty' })
  })

  it('nudges gently for anything else', () => {
    expect(visitorReply('LS')).toEqual({ kind: 'nudge', input: 'LS', nudge: NUDGE_CAPITALS })
    expect(visitorReply('Ls')).toMatchObject({ nudge: NUDGE_CAPITALS })
    expect(visitorReply('ls -la')).toMatchObject({ kind: 'nudge', nudge: NUDGE_EXTRA })
    expect(visitorReply('whoami')).toMatchObject({ kind: 'nudge', nudge: NUDGE_OTHER })
    expect(visitorReply('rm -rf /')).toMatchObject({ kind: 'nudge', nudge: NUDGE_OTHER })
    expect(visitorReply('lsblk')).toMatchObject({ nudge: NUDGE_OTHER })
  })

  it('has no em or en dashes in its words', () => {
    const dash = /[–—]/
    for (const text of [NUDGE_CAPITALS, NUDGE_EXTRA, NUDGE_OTHER, ghostSummary()]) expect(text).not.toMatch(dash)
  })
})
