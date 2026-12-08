import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadProgress } from './progress'
import { checksum, levelsClearedIn, makeSaveCode, PROBLEM_TEXT, readSaveCode, type SavedData } from './saveCode'
import { exportSaveCode, importSaveCode, onSavedDataChanged, readSavedData } from './savedData'

const SAVE: SavedData = {
  'plq.progress': JSON.stringify({
    version: 1,
    completed: { 'w1-l1-what-is-linux': true, 'w1-l2-distro-families': true },
    introSeen: true,
    secrets: {},
    bonusXp: 10,
  }),
  'plq.highScores': JSON.stringify({ snake: 120 }),
  'plq.showMap': '0',
}

/** The same code with one character of its data changed. */
function tamper(code: string): string {
  const [start, payload, check] = code.split('.')
  const at = Math.floor(payload.length / 2)
  const swapped = payload[at] === 'A' ? 'B' : 'A'
  return [start, payload.slice(0, at) + swapped + payload.slice(at + 1), check].join('.')
}

beforeEach(() => {
  localStorage.clear()
})

describe('save code format', () => {
  it('round trips saved data exactly', () => {
    const code = makeSaveCode(SAVE)
    expect(code).toMatch(/^PLQ1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/)
    expect(readSaveCode(code)).toEqual({ ok: true, data: SAVE })
  })

  it('round trips text outside ASCII and an empty save', () => {
    const odd: SavedData = { 'plq.note': 'Pip says héllo, 你好, 🐧 "quotes" \\ and\nnew lines' }
    expect(readSaveCode(makeSaveCode(odd))).toEqual({ ok: true, data: odd })
    expect(readSaveCode(makeSaveCode({}))).toEqual({ ok: true, data: {} })
  })

  it('gives the same code whatever order the keys were saved in', () => {
    const reversed = Object.fromEntries(Object.entries(SAVE).reverse())
    expect(makeSaveCode(reversed)).toBe(makeSaveCode(SAVE))
  })

  it('reads a code that picked up spaces and line breaks on the way', () => {
    const code = makeSaveCode(SAVE)
    const wrapped = `  ${code.slice(0, 20)}\n${code.slice(20, 50)} \r\n${code.slice(50)}\n`
    expect(readSaveCode(wrapped)).toEqual({ ok: true, data: SAVE })
  })

  it('refuses nothing at all, and text that is not a save code', () => {
    expect(readSaveCode('')).toEqual({ ok: false, problem: 'empty' })
    expect(readSaveCode('  \n ')).toEqual({ ok: false, problem: 'empty' })
    for (const text of ['hello', 'ls -la', '{"plq.progress":"{}"}', 'PLQ.abc.def', 'XYZ1.abc.12345678']) {
      expect(readSaveCode(text), text).toEqual({ ok: false, problem: 'not-a-code' })
    }
  })

  it('refuses a code from a newer version', () => {
    const [, payload, check] = makeSaveCode(SAVE).split('.')
    expect(readSaveCode(`PLQ2.${payload}.${check}`)).toEqual({ ok: false, problem: 'newer-version' })
  })

  it('refuses a broken code: cut short, changed, or with a wrong checksum', () => {
    const code = makeSaveCode(SAVE)
    const [start, payload, check] = code.split('.')
    const broken = [
      code.slice(0, -1),
      code.slice(0, code.length / 2),
      tamper(code),
      `${start}.${payload}.00000000`,
      `${start}.${payload}`,
      `${start}.${payload}.${check}.extra`,
      `${start}..${checksum('')}`,
      `PLQ0.${payload}.${check}`,
      `${start}.${payload}!.${check}`,
    ]
    for (const bad of broken) expect(readSaveCode(bad), bad).toEqual({ ok: false, problem: 'damaged' })
  })

  it('refuses a code with a valid checksum but the wrong kind of data inside', () => {
    const wrap = (json: string) => {
      const payload = btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      return `PLQ1.${payload}.${checksum(payload)}`
    }
    const bad = [
      'not json',
      '[]',
      'null',
      '"text"',
      '42',
      '{"other.key":"x"}',
      '{"plq.":"x"}',
      '{"plq.progress":{"completed":{}}}',
      '{"plq.progress":1}',
      '{"plq.ok":"x","token":"x"}',
    ]
    for (const json of bad) expect(readSaveCode(wrap(json)), json).toEqual({ ok: false, problem: 'damaged' })
    expect(readSaveCode(wrap('{"plq.ok":"x"}'))).toEqual({ ok: true, data: { 'plq.ok': 'x' } })
  })

  it('refuses an enormous paste without trying to read it', () => {
    expect(readSaveCode(`PLQ1.${'A'.repeat(300_000)}.00000000`)).toEqual({ ok: false, problem: 'damaged' })
  })

  it('has a friendly message for every problem, each saying nothing changed or what to do', () => {
    for (const text of Object.values(PROBLEM_TEXT)) expect(text.length).toBeGreaterThan(20)
    expect(PROBLEM_TEXT.damaged).toContain('Nothing was changed')
    expect(PROBLEM_TEXT['not-a-code']).toContain('Nothing was changed')
  })

  it('counts the cleared levels in a save', () => {
    expect(levelsClearedIn(SAVE)).toBe(2)
    expect(levelsClearedIn({})).toBe(0)
    expect(levelsClearedIn({ 'plq.progress': 'not json' })).toBe(0)
    expect(levelsClearedIn({ 'plq.progress': '{"completed":7}' })).toBe(0)
  })
})

describe('export and import', () => {
  it('exports every plq. key and nothing else', () => {
    for (const [key, value] of Object.entries(SAVE)) localStorage.setItem(key, value)
    localStorage.setItem('other-site', 'private')
    const read = readSaveCode(exportSaveCode())
    expect(read).toEqual({ ok: true, data: SAVE })
  })

  it('imports into another browser: old data goes, the save arrives, other keys stay', () => {
    for (const [key, value] of Object.entries(SAVE)) localStorage.setItem(key, value)
    const code = exportSaveCode()

    localStorage.clear()
    localStorage.setItem('plq.weakSpots', JSON.stringify({ version: 1, counts: { ls: 4 } }))
    localStorage.setItem('other-site', 'private')
    const changed = vi.fn()
    const stop = onSavedDataChanged(changed)

    expect(importSaveCode(code)).toEqual({ ok: true })
    expect(readSavedData()).toEqual(SAVE)
    expect(localStorage.getItem('plq.weakSpots')).toBeNull()
    expect(localStorage.getItem('other-site')).toBe('private')
    expect(Object.keys(loadProgress().completed)).toHaveLength(2)
    expect(changed).toHaveBeenCalledTimes(1)
    stop()
  })

  it('changes nothing when the code is bad', () => {
    localStorage.setItem('plq.progress', SAVE['plq.progress'])
    const changed = vi.fn()
    const stop = onSavedDataChanged(changed)
    const code = makeSaveCode({ 'plq.progress': '{}' })

    for (const bad of ['', 'hello', tamper(code), code.slice(0, -3)]) {
      expect(importSaveCode(bad).ok, bad).toBe(false)
      expect(readSavedData()).toEqual({ 'plq.progress': SAVE['plq.progress'] })
    }
    expect(changed).not.toHaveBeenCalled()
    stop()
  })

  it('puts the old data back if the browser refuses to save part way', () => {
    const before = { 'plq.progress': '{"old":true}', 'plq.daily': '{"streak":3}' }
    for (const [key, value] of Object.entries(before)) localStorage.setItem(key, value)
    const code = makeSaveCode(SAVE)

    const realSet = Storage.prototype.setItem
    let calls = 0
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      calls += 1
      if (calls === 2) throw new DOMException('full', 'QuotaExceededError')
      realSet.call(this, key, value)
    })
    const outcome = importSaveCode(code)
    spy.mockRestore()

    expect(outcome).toEqual({ ok: false, problem: 'storage' })
    expect(readSavedData()).toEqual(before)
  })
})
