import { describe, expect, it } from 'vitest'

import { C } from '../../game/pixelArt/palette'
import type { Control, GameInput, Point } from '../types'
import {
  HEIGHT,
  HOOK_MAX,
  HOOK_MIN,
  HOOK_X,
  KINDS,
  MAX_SWIMMERS,
  NIBBLE_MS,
  ROUND_MS,
  WIDTH,
  createFishing,
  dayPart,
  drawFishing,
  kindForRoll,
  pipsFishing,
  reaches,
  updateFishing,
  type CatchKind,
  type FishingState,
  type Swimmer,
} from './pipsFishing'

const input = (pressed: Control[] = [], held: Control[] = [], taps: Point[] = []): GameInput => ({
  held: new Set(held),
  pressed: new Set(pressed),
  taps,
})

/** A quiet pond: nothing spawns unless the test asks for it. */
const quiet = (extra: Partial<FishingState> = {}): FishingState => ({ ...createFishing(3), spawnAcc: -1e9, ...extra })

const swimmer = (kind: CatchKind, extra: Partial<Swimmer> = {}): Swimmer => ({
  kind,
  x: HOOK_X,
  y: 78,
  dir: 1,
  nibbled: false,
  ...extra,
})

/** Run until the game is over or the step limit is reached. */
function run(s: FishingState, steps: number, each: GameInput = input()): FishingState {
  for (let i = 0; i < steps && !s.over; i++) s = updateFishing(s, each, 16)
  return s
}

/** Something nibbling at the hook, ready to be hooked. */
const nibbling = (kind: CatchKind, extra: Partial<FishingState> = {}): FishingState =>
  updateFishing(quiet({ swimmers: [swimmer(kind)], ...extra }), input(), 16)

describe("Pip's Fishing", () => {
  it('starts with an empty pond, no score and a 90 second day', () => {
    const s = createFishing(1)
    expect(s.swimmers).toEqual([])
    expect(s.score).toBe(0)
    expect(s.timeLeft).toBe(ROUND_MS)
    expect(s.over).toBe(false)
  })

  it('moves the hook with up and down, and keeps it in the water', () => {
    const start = quiet()
    expect(updateFishing(start, input([], ['down']), 100).hookY).toBeGreaterThan(start.hookY)
    expect(updateFishing(start, input([], ['up']), 100).hookY).toBeLessThan(start.hookY)
    expect(run(start, 400, input([], ['down'])).hookY).toBe(HOOK_MAX)
    expect(run(start, 400, input([], ['up'])).hookY).toBe(HOOK_MIN)
  })

  it('a tap in the water sends the hook to that depth', () => {
    let s = updateFishing(quiet(), input([], [], [{ x: 20, y: 150 }]), 16)
    expect(s.targetY).toBe(150)
    s = run(s, 200)
    expect(s.hookY).toBe(150)
    expect(s.targetY).toBeNull()
  })

  it('a swimmer that reaches the hook nibbles', () => {
    const s = nibbling('small')
    expect(s.nibble?.swimmer.kind).toBe('small')
    expect(s.swimmers).toEqual([])
    expect(s.score).toBe(0)
  })

  it('one that passes above or below the hook does not', () => {
    expect(reaches(swimmer('small', { y: 100 }), 78)).toBe(false)
    expect(reaches(swimmer('small', { x: HOOK_X - 30 }), 78)).toBe(false)
    const s = updateFishing(quiet({ swimmers: [swimmer('big', { y: 140 })] }), input(), 16)
    expect(s.nibble).toBeNull()
  })

  it('Space or Enter during a nibble hooks it, and Pip reels it in for its points', () => {
    let s = updateFishing(nibbling('striped'), input(['action']), 16)
    expect(s.hooked).toBe('striped')
    expect(s.score).toBe(0)
    s = run(s, 200)
    expect(s.hooked).toBeNull()
    expect(s.score).toBe(KINDS.striped.points)
    expect(s.caught).toBe(1)
  })

  it('a tap hooks it too', () => {
    const s = updateFishing(nibbling('small'), input([], [], [{ x: 5, y: 5 }]), 16)
    expect(s.hooked).toBe('small')
  })

  it('landing a catch plays a sound and sends the hook back to the same depth', () => {
    let s = updateFishing(nibbling('small', { hookY: 80 }), input(['action']), 16)
    const events: string[] = []
    for (let i = 0; i < 400; i++) {
      s = updateFishing(s, input(), 16)
      events.push(...s.events)
    }
    expect(events).toContain('score')
    expect(s.hookY).toBe(80)
  })

  it('deeper fish are worth more, and the golden fish most', () => {
    expect(KINDS.small.points).toBeLessThan(KINDS.striped.points)
    expect(KINDS.striped.points).toBeLessThan(KINDS.big.points)
    expect(KINDS.big.points).toBeLessThan(KINDS.golden.points)
    expect(KINDS.small.maxY).toBeLessThan(KINDS.striped.minY)
    expect(KINDS.striped.maxY).toBeLessThan(KINDS.big.minY)
  })

  it('scores add up over several catches', () => {
    let s = quiet()
    for (const kind of ['small', 'big', 'golden'] as const) {
      s = updateFishing({ ...s, swimmers: [swimmer(kind, { y: s.hookY })] }, input(), 16)
      s = run(updateFishing(s, input(['action']), 16), 300)
    }
    expect(s.score).toBe(KINDS.small.points + KINDS.big.points + KINDS.golden.points)
    expect(s.caught).toBe(3)
  })

  it('a boot is worth nothing, costs nothing and is not a fish', () => {
    const s = run(updateFishing(nibbling('boot', { score: 50 }), input(['action']), 16), 300)
    expect(s.score).toBe(50)
    expect(s.caught).toBe(0)
    expect(s.popup === null || s.popup.kind === 'boot').toBe(true)
  })

  it('a missed nibble costs nothing: it swims on and does not nibble again', () => {
    const s = run(nibbling('small', { score: 30 }), Math.ceil(NIBBLE_MS / 16) + 2)
    expect(s.nibble).toBeNull()
    expect(s.hooked).toBeNull()
    expect(s.score).toBe(30)
    expect(s.swimmers).toHaveLength(1)
    expect(s.swimmers[0].nibbled).toBe(true)
    expect(reaches({ ...s.swimmers[0], x: HOOK_X }, s.hookY)).toBe(false)
  })

  it('pressing Space with nothing nibbling does nothing', () => {
    const s = updateFishing(quiet({ score: 20 }), input(['action']), 16)
    expect(s.score).toBe(20)
    expect(s.hooked).toBeNull()
    expect(s.events).toEqual([])
  })

  it('swimmers arrive over time, never more than the pond holds, and leave at the far edge', () => {
    let s = createFishing(11)
    let most = 0
    for (let t = 0; t < 40_000; t += 16) {
      // Keep the hook out of the way at the top.
      s = updateFishing({ ...s, hookY: HOOK_MIN, nibble: null }, input(), 16)
      most = Math.max(most, s.swimmers.length)
      for (const f of s.swimmers) expect(Math.abs(f.x - WIDTH / 2)).toBeLessThan(WIDTH / 2 + 20)
    }
    expect(most).toBeGreaterThan(1)
    expect(most).toBeLessThanOrEqual(MAX_SWIMMERS)
  })

  it('the same seed gives the same day', () => {
    const a = run(createFishing(77), 2000)
    const b = run(createFishing(77), 2000)
    expect(a).toEqual(b)
    expect(a.swimmers.length).toBeGreaterThan(0)
  })

  it('every kind turns up, each in its own band of water', () => {
    expect(kindForRoll(0)).toBe('small')
    expect(kindForRoll(0.5)).toBe('striped')
    expect(kindForRoll(0.8)).toBe('big')
    expect(kindForRoll(0.9)).toBe('golden')
    expect(kindForRoll(0.99)).toBe('boot')
    const shares = Object.values(KINDS).reduce((sum, k) => sum + k.share, 0)
    expect(shares).toBe(100)
    for (const k of Object.values(KINDS)) {
      expect(k.minY).toBeGreaterThanOrEqual(HOOK_MIN)
      expect(k.maxY).toBeLessThanOrEqual(HOOK_MAX)
    }
  })

  it('the day goes from day to sunset to night', () => {
    expect(dayPart({ timeLeft: ROUND_MS })).toBe('day')
    expect(dayPart({ timeLeft: ROUND_MS * 0.3 })).toBe('sunset')
    expect(dayPart({ timeLeft: 1000 })).toBe('night')
  })

  it('the round ends at nightfall', () => {
    const s = updateFishing(quiet({ timeLeft: 10, score: 70 }), input(), 16)
    expect(s.over).toBe(true)
    expect(s.timeLeft).toBe(0)
    expect(pipsFishing.isOver(s)).toBe(true)
    expect(pipsFishing.score(s)).toBe(70)
    // A gentle ending: no "lose" or "over" buzz, which would also shake the screen.
    expect(s.events).toEqual(['level'])
    // Nothing more happens after that.
    expect(updateFishing(s, input(['action'], ['down']), 16).hookY).toBe(s.hookY)
  })

  it('a catch on the line at nightfall is landed before the round ends', () => {
    let s = updateFishing(nibbling('big', { timeLeft: 40 }), input(['action']), 16)
    s = updateFishing(s, input(), 100)
    expect(s.timeLeft).toBe(0)
    expect(s.over).toBe(false)
    s = run(s, 300)
    expect(s.over).toBe(true)
    expect(s.score).toBe(KINDS.big.points)
  })

  it('nothing new nibbles once the day is over', () => {
    const s = updateFishing(quiet({ timeLeft: 10, swimmers: [swimmer('golden')] }), input(), 16)
    expect(s.nibble).toBeNull()
    expect(s.over).toBe(true)
  })

  it('has keyboard and touch controls, and a HUD with score, fish and time', () => {
    expect(pipsFishing.touch.flat().map((b) => b.control)).toEqual(['up', 'action', 'down'])
    expect(pipsFishing.hud(createFishing(1))).toEqual([
      { label: 'SCORE', value: '0' },
      { label: 'FISH', value: '0' },
      { label: 'TIME', value: '90' },
    ])
    expect(pipsFishing.tips.length).toBeGreaterThan(0)
  })

  it('draws inside the canvas with palette colours only', () => {
    const palette = new Set<string>(Object.values(C))
    const used = new Set<string>()
    const ctx = {
      set fillStyle(v: string) {
        used.add(v)
      },
      fillRect(x: number, y: number, w: number, h: number) {
        expect(x).toBeGreaterThanOrEqual(-20)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(x + w).toBeLessThanOrEqual(WIDTH + 20)
        expect(y + h).toBeLessThanOrEqual(HEIGHT)
      },
    } as unknown as CanvasRenderingContext2D
    const all = (['small', 'striped', 'big', 'golden', 'boot'] as const).map((kind, i) =>
      swimmer(kind, { x: 20 + i * 25, dir: i % 2 ? 1 : -1 }),
    )
    for (const timeLeft of [ROUND_MS, ROUND_MS * 0.3, 1000]) {
      const s = quiet({ timeLeft, swimmers: all, popup: { kind: 'boot', msLeft: 500 } })
      drawFishing(ctx, s, { time: 0, reducedMotion: false })
      drawFishing(ctx, { ...s, nibble: { swimmer: swimmer('big'), msLeft: 500 } }, { time: 600, reducedMotion: true })
      drawFishing(ctx, { ...s, hooked: 'golden', popup: { kind: 'golden', msLeft: 500 } }, { time: 0, reducedMotion: false })
    }
    for (const colour of used) expect(palette.has(colour), colour).toBe(true)
  })
})
