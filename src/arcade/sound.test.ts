import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { setSetting } from './settings'
import { LEVEL_CLEAR_TUNE, playTune } from './sound'

type Started = { freq: number; start: number; stop: number }

let made = 0
let started: Started[] = []
let failing = false

class FakeAudioContext {
  state = 'running'
  currentTime = 2
  destination = {}
  constructor() {
    made++
  }
  createOscillator() {
    if (failing) throw new Error('audio refused')
    const note: Started = { freq: 0, start: 0, stop: 0 }
    started.push(note)
    return {
      type: 'sine',
      frequency: {
        setValueAtTime: (freq: number) => {
          note.freq = freq
        },
      },
      connect: <T>(next: T) => next,
      start: (at: number) => {
        note.start = at
      },
      stop: (at: number) => {
        note.stop = at
      },
    }
  }
  createGain() {
    return {
      gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
      connect: <T>(next: T) => next,
    }
  }
}

beforeEach(() => {
  made = 0
  started = []
  failing = false
  vi.stubGlobal('AudioContext', FakeAudioContext)
})

afterEach(() => {
  setSetting('sound', false)
  vi.unstubAllGlobals()
})

describe('playTune (the level clear tune)', () => {
  it('is short, with every note long enough not to be a click', () => {
    const total = LEVEL_CLEAR_TUNE.reduce((ms, note) => ms + note.ms, 0)
    expect(total).toBeLessThanOrEqual(800)
    expect(LEVEL_CLEAR_TUNE.every((note) => note.ms >= 50)).toBe(true)
  })

  it('plays nothing, and asks the browser for nothing, while sound is off', () => {
    setSetting('sound', false)
    playTune()
    expect(made).toBe(0)
    expect(started).toHaveLength(0)
  })

  it('plays the notes one after another when sound is on', () => {
    setSetting('sound', true)
    playTune()
    expect(started.map((n) => n.freq)).toEqual(LEVEL_CLEAR_TUNE.map((n) => n.freq))
    expect(started[0].start).toBe(2)
    for (let i = 1; i < started.length; i++) {
      expect(started[i].start).toBeCloseTo(started[i - 1].stop)
    }
  })

  it('stays quiet, without an error, when the browser refuses audio', () => {
    setSetting('sound', true)
    failing = true
    expect(() => playTune()).not.toThrow()
    expect(started).toHaveLength(0)
  })
})
