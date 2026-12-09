import type { SpriteRows } from '../../game/pixelArt/canvas'
import { C } from '../../game/pixelArt/palette'
import { PIP, PIP_LEGEND } from '../../game/pixelArt/sprites'
import { drawPixelText, drawSprite, pixelTextWidth } from '../draw'
import { nextRandom } from '../random'
import { FISHING_TIPS } from '../tips'
import type { DrawOptions, GameDef, GameEvent, GameInput } from '../types'

// Pip's Fishing: a calm game. Pip sits by a hole in the ice. Move the hook up
// and down, and when something nibbles, hook it and Pip reels it in. Nothing
// can go wrong: a missed nibble just swims on, and a boot is worth nothing.
// A round is one day on the ice, 90 seconds, and ends at nightfall.

export const WIDTH = 160
export const HEIGHT = 176
/** Top of the ice sheet. Pip sits on it. */
export const ICE_Y = 46
/** Where the ice ends and the water starts. A reeled-in catch lands here. */
export const WATER_Y = 54
/** The line hangs straight down here. */
export const HOOK_X = 104
/** How shallow and how deep the hook can go. */
export const HOOK_MIN = 62
export const HOOK_MAX = 164
/** Hook speed while the player moves it, and while Pip reels, in pixels a second. */
export const HOOK_SPEED = 50
export const REEL_SPEED = 70
export const ROUND_MS = 90_000
/** How long a nibble lasts before the fish loses interest. */
export const NIBBLE_MS = 1500
export const SPAWN_MS = 1500
export const MAX_SWIMMERS = 6
/** How close to the hook a swimmer must pass to nibble. */
export const BITE_X = 3
export const BITE_Y = 5
/** How long the "+20" stays up after a catch. */
export const POPUP_MS = 1100

export type CatchKind = 'small' | 'striped' | 'big' | 'golden' | 'boot'

type KindInfo = {
  points: number
  /** Pixels a second. */
  speed: number
  /** The band of water it swims in. */
  minY: number
  maxY: number
  /** Out of 100: how often it turns up. */
  share: number
}

/** Deeper fish are slower and worth more. The golden fish is rare and quick. */
export const KINDS: Readonly<Record<CatchKind, KindInfo>> = {
  small: { points: 10, speed: 22, minY: 64, maxY: 88, share: 45 },
  striped: { points: 20, speed: 16, minY: 96, maxY: 122, share: 28 },
  big: { points: 40, speed: 11, minY: 134, maxY: 160, share: 16 },
  golden: { points: 60, speed: 28, minY: 70, maxY: 158, share: 5 },
  boot: { points: 0, speed: 10, minY: 124, maxY: 160, share: 6 },
}

const KIND_ORDER: readonly CatchKind[] = ['small', 'striped', 'big', 'golden', 'boot']

export type Swimmer = {
  kind: CatchKind
  /** Centre, in canvas pixels. */
  x: number
  y: number
  dir: 1 | -1
  /** It nibbled once and lost interest, so it will not nibble again. */
  nibbled: boolean
}

export type FishingState = {
  hookY: number
  /** Where a tap asked the hook to go, if anywhere. */
  targetY: number | null
  swimmers: Swimmer[]
  /** Something is nibbling at the hook right now. */
  nibble: { swimmer: Swimmer; msLeft: number } | null
  /** What is on the hook while Pip reels it in. */
  hooked: CatchKind | null
  /** The depth the hook goes back to after a catch. */
  castY: number
  /** The last catch, shown for a moment. */
  popup: { kind: CatchKind; msLeft: number } | null
  timeLeft: number
  score: number
  /** Fish landed (boots do not count). */
  caught: number
  spawnAcc: number
  seed: number
  over: boolean
  events: GameEvent[]
}

export function createFishing(seed: number): FishingState {
  return {
    hookY: 78,
    targetY: null,
    swimmers: [],
    nibble: null,
    hooked: null,
    castY: 78,
    popup: null,
    timeLeft: ROUND_MS,
    score: 0,
    caught: 0,
    spawnAcc: SPAWN_MS - 400,
    seed,
    over: false,
    events: [],
  }
}

const clampHook = (y: number) => Math.min(HOOK_MAX, Math.max(HOOK_MIN, y))

/** Which kind a roll from 0 to 1 gives, by each kind's share. */
export function kindForRoll(roll: number): CatchKind {
  let left = roll * 100
  for (const kind of KIND_ORDER) {
    left -= KINDS[kind].share
    if (left < 0) return kind
  }
  return 'small'
}

/** A new swimmer comes in from the left or the right edge. */
export function spawn(s: FishingState): FishingState {
  const [kindRoll, seedA] = nextRandom(s.seed)
  const [depthRoll, seedB] = nextRandom(seedA)
  const [sideRoll, seedC] = nextRandom(seedB)
  const kind = kindForRoll(kindRoll)
  const info = KINDS[kind]
  const dir = sideRoll < 0.5 ? 1 : -1
  const swimmer: Swimmer = {
    kind,
    x: dir === 1 ? -12 : WIDTH + 12,
    y: Math.round(info.minY + depthRoll * (info.maxY - info.minY)),
    dir,
    nibbled: false,
  }
  return { ...s, swimmers: [...s.swimmers, swimmer], seed: seedC }
}

/** Is this swimmer close enough to the hook to nibble? */
export function reaches(f: Swimmer, hookY: number): boolean {
  return !f.nibbled && Math.abs(f.x - HOOK_X) <= BITE_X && Math.abs(f.y - hookY) <= BITE_Y
}

/** The catch reaches the ice: count it, and send the hook back down. */
function land(s: FishingState, kind: CatchKind): FishingState {
  const points = KINDS[kind].points
  const event: GameEvent = kind === 'golden' ? 'bonus' : kind === 'boot' ? 'bounce' : 'score'
  return {
    ...s,
    hooked: null,
    hookY: HOOK_MIN,
    targetY: s.castY,
    score: s.score + points,
    caught: s.caught + (kind === 'boot' ? 0 : 1),
    popup: { kind, msLeft: POPUP_MS },
    events: [...s.events, event],
  }
}

export function updateFishing(state: FishingState, input: GameInput, dt: number): FishingState {
  if (state.over) return state.events.length ? { ...state, events: [] } : state
  let s: FishingState = { ...state, events: [] }
  const step = dt / 1000

  if (s.popup) {
    const msLeft = s.popup.msLeft - dt
    s = { ...s, popup: msLeft > 0 ? { ...s.popup, msLeft } : null }
  }

  if (s.hooked) {
    // Pip reels it in. Nothing can get away.
    const hookY = s.hookY - REEL_SPEED * step
    s = hookY <= WATER_Y ? land(s, s.hooked) : { ...s, hookY }
  } else if (s.nibble) {
    // Space, Enter or a tap hooks it. Waiting too long just lets it swim on.
    if (input.pressed.has('action') || input.taps.length > 0) {
      s = { ...s, hooked: s.nibble.swimmer.kind, castY: s.hookY, nibble: null, events: [...s.events, 'hit'] }
    } else {
      const msLeft = s.nibble.msLeft - dt
      s =
        msLeft > 0
          ? { ...s, nibble: { ...s.nibble, msLeft } }
          : { ...s, nibble: null, swimmers: [...s.swimmers, { ...s.nibble.swimmer, nibbled: true }] }
    }
  } else {
    // Move the hook: held keys win over a tapped depth.
    let { hookY, targetY } = s
    const tap = input.taps[input.taps.length - 1]
    if (tap) targetY = clampHook(tap.y)
    const up = input.held.has('up') || input.pressed.has('up')
    const down = input.held.has('down') || input.pressed.has('down')
    if (up !== down) {
      targetY = null
      hookY += (down ? 1 : -1) * HOOK_SPEED * step
    } else if (targetY !== null) {
      const gap = targetY - hookY
      const move = HOOK_SPEED * step
      if (Math.abs(gap) <= move) {
        hookY = targetY
        targetY = null
      } else hookY += Math.sign(gap) * move
    }
    s = { ...s, hookY: clampHook(hookY), targetY }
  }

  // Everything drifts along, and leaves at the far edge.
  s = {
    ...s,
    swimmers: s.swimmers
      .map((f) => ({ ...f, x: f.x + f.dir * KINDS[f.kind].speed * step }))
      .filter((f) => f.x > -20 && f.x < WIDTH + 20),
  }

  const timeLeft = Math.max(0, s.timeLeft - dt)
  s = { ...s, timeLeft }

  // A free hook can get a nibble, while there is still daylight.
  if (!s.hooked && !s.nibble && timeLeft > 0) {
    const i = s.swimmers.findIndex((f) => reaches(f, s.hookY))
    if (i >= 0) {
      const swimmer = { ...s.swimmers[i], x: HOOK_X, y: s.hookY }
      s = {
        ...s,
        swimmers: s.swimmers.filter((_, j) => j !== i),
        nibble: { swimmer, msLeft: NIBBLE_MS },
        targetY: null,
        events: [...s.events, 'bounce'],
      }
    }
  }

  s = { ...s, spawnAcc: s.spawnAcc + dt }
  if (s.spawnAcc >= SPAWN_MS) {
    s = { ...s, spawnAcc: 0 }
    if (timeLeft > 0 && s.swimmers.length < MAX_SWIMMERS) s = spawn(s)
  }

  // Nightfall ends the round, but a catch on the line is finished first.
  if (timeLeft === 0 && !s.hooked && !s.nibble) return { ...s, over: true, events: [...s.events, 'level'] }
  return s
}

// ---- Drawing -------------------------------------------------------------

const SMALL: SpriteRows = ['C...CCC..', 'CC.CCCCC.', 'CCCCCCKCC', 'CC.CCWWC.', 'C...CCC..']

const STRIPED: SpriteRows = [
  '.....OOOO...',
  'O..OOYOOYOO.',
  'OO.OOYOOYOOO',
  'OOOOOYOOYOKO',
  'OO.OOYOOYOOO',
  'O..OOYOOYOO.',
  '.....OOOO...',
]

const BIG: SpriteRows = [
  '......GGGGGG....',
  'G...GGGGGGGGGG..',
  'GG.GGGGGGGGGGGG.',
  'GGGGGGGGGGGGKGGG',
  'GGGGGGGGGGGGGGGG',
  'GGGWWWWWWWWWWGG.',
  'GG.WWWWWWWWWWW..',
  'G...WWWWWWWW....',
  '......WWWW......',
]

const BOOT: SpriteRows = ['.BBBB...', '.BYYB...', '.BBBB...', '.BBBB...', '.BBBBB..', '.BBBBBBB', '.BBBBBBB', 'DDDDDDDD']

const HOOK: SpriteRows = ['.H.', '.H.', 'H.H', 'HHH']

const PLUS: SpriteRows = ['...', '.#.', '###', '.#.', '...']

type Look = { rows: SpriteRows; legend: Readonly<Record<string, string>> }

const LOOKS: Readonly<Record<CatchKind, Look>> = {
  small: { rows: SMALL, legend: { C: C.cyan, K: C.deep, W: C.white } },
  striped: { rows: STRIPED, legend: { O: C.orange, Y: C.yellow, K: C.deep } },
  big: { rows: BIG, legend: { G: C.grey, W: C.white, K: C.deep } },
  golden: { rows: SMALL, legend: { C: C.yellow, K: C.deep, W: C.white } },
  boot: { rows: BOOT, legend: { B: C.wood, D: C.woodDark, Y: C.beige } },
}

const flip = (rows: SpriteRows): SpriteRows => rows.map((row) => [...row].reverse().join(''))

function drawCatch(ctx: CanvasRenderingContext2D, kind: CatchKind, x: number, y: number, dir: 1 | -1): void {
  const look = LOOKS[kind]
  const rows = dir === 1 ? look.rows : flip(look.rows)
  drawSprite(ctx, Math.round(x - rows[0].length / 2), Math.round(y - rows.length / 2), rows, look.legend)
}

/** The day goes by in three steps: day, sunset, night. */
export function dayPart(s: Pick<FishingState, 'timeLeft'>): 'day' | 'sunset' | 'night' {
  const gone = 1 - s.timeLeft / ROUND_MS
  return gone < 0.6 ? 'day' : gone < 0.88 ? 'sunset' : 'night'
}

function drawSky(ctx: CanvasRenderingContext2D, part: 'day' | 'sunset' | 'night'): void {
  if (part === 'day') {
    ctx.fillStyle = C.sky
    ctx.fillRect(0, 0, WIDTH, ICE_Y)
    ctx.fillStyle = C.yellow
    ctx.fillRect(132, 8, 10, 10)
    ctx.fillStyle = C.white
    ctx.fillRect(14, 10, 18, 3)
    ctx.fillRect(18, 7, 10, 3)
  } else if (part === 'sunset') {
    ctx.fillStyle = C.purple
    ctx.fillRect(0, 0, WIDTH, 16)
    ctx.fillStyle = C.red
    ctx.fillRect(0, 16, WIDTH, 12)
    ctx.fillStyle = C.orange
    ctx.fillRect(0, 28, WIDTH, ICE_Y - 28)
    ctx.fillStyle = C.yellow
    ctx.fillRect(132, 30, 10, 10)
  } else {
    ctx.fillStyle = C.bg
    ctx.fillRect(0, 0, WIDTH, ICE_Y)
    ctx.fillStyle = C.white
    for (const [x, y] of [[12, 8], [40, 16], [58, 5], [92, 12], [150, 22], [118, 6], [26, 28]]) ctx.fillRect(x, y, 1, 1)
    ctx.fillStyle = C.soft
    ctx.fillRect(132, 8, 8, 8)
    ctx.fillStyle = C.bg
    ctx.fillRect(135, 8, 5, 5)
  }
  // Far-off ice hills.
  ctx.fillStyle = part === 'night' ? C.slate : C.soft
  ctx.fillRect(0, 40, 34, 6)
  ctx.fillRect(6, 36, 18, 4)
  ctx.fillRect(126, 38, 34, 8)
  ctx.fillRect(138, 33, 16, 5)
}

function drawWater(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.blue
  ctx.fillRect(0, WATER_Y, WIDTH, 38)
  ctx.fillStyle = C.panel2
  ctx.fillRect(0, 92, WIDTH, 36)
  ctx.fillStyle = C.uniLine
  ctx.fillRect(0, 128, WIDTH, HEIGHT - 6 - 128)
  // The bottom, with a few weeds.
  ctx.fillStyle = C.night
  ctx.fillRect(0, HEIGHT - 6, WIDTH, 6)
  ctx.fillStyle = C.teal
  for (const [x, h] of [[10, 9], [14, 5], [48, 7], [77, 10], [81, 6], [124, 8], [150, 6]]) ctx.fillRect(x, HEIGHT - 6 - h, 2, h)
}

function drawIce(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.soft
  ctx.fillRect(0, ICE_Y, WIDTH, WATER_Y - ICE_Y)
  ctx.fillStyle = C.white
  ctx.fillRect(0, ICE_Y, WIDTH, 2)
  ctx.fillStyle = C.grey
  ctx.fillRect(0, WATER_Y - 1, WIDTH, 1)
  // The fishing hole.
  ctx.fillStyle = C.blue
  ctx.fillRect(HOOK_X - 9, ICE_Y, 19, WATER_Y - ICE_Y)
  ctx.fillStyle = C.grey
  ctx.fillRect(HOOK_X - 10, ICE_Y, 1, WATER_Y - ICE_Y)
  ctx.fillRect(HOOK_X + 10, ICE_Y, 1, WATER_Y - ICE_Y)
}

const ROD_TIP_Y = 24

function drawPipAndRod(ctx: CanvasRenderingContext2D): void {
  drawSprite(ctx, HOOK_X - 40, ICE_Y - 15, PIP, PIP_LEGEND)
  // The rod, from Pip's flipper up to the tip above the hole, in pixel steps.
  ctx.fillStyle = C.wood
  for (let i = 0; i <= 12; i++) ctx.fillRect(HOOK_X - 25 + i * 2, 40 - Math.round((i * (40 - ROD_TIP_Y)) / 12), 2, 2)
}

/** A small label on a dark plate, so it reads on any sky. */
function drawPlate(ctx: CanvasRenderingContext2D, cx: number, y: number, text: string, colour: string, plus: boolean): void {
  const w = pixelTextWidth(text) + (plus ? 4 : 0)
  const x = Math.round(cx - w / 2)
  ctx.fillStyle = C.deep
  ctx.fillRect(x - 2, y - 2, w + 4, 9)
  if (plus) drawSprite(ctx, x, y, PLUS, { '#': colour })
  drawPixelText(ctx, x + (plus ? 4 : 0), y, text, colour)
}

export function drawFishing(ctx: CanvasRenderingContext2D, s: FishingState, opts: DrawOptions): void {
  drawSky(ctx, dayPart(s))
  drawWater(ctx)
  drawIce(ctx)
  drawPipAndRod(ctx)

  for (const f of s.swimmers) drawCatch(ctx, f.kind, f.x, f.y, f.dir)

  // The line and the hook.
  const hookY = Math.round(s.hookY)
  ctx.fillStyle = C.white
  ctx.fillRect(HOOK_X, ROD_TIP_Y, 1, hookY - ROD_TIP_Y)
  drawSprite(ctx, HOOK_X - 1, hookY, HOOK, { H: C.white })

  if (s.nibble) {
    // A slow one pixel tug, about once a second. Still with reduced motion.
    const tug = opts.reducedMotion ? 0 : Math.floor(opts.time / 500) % 2
    const f = s.nibble.swimmer
    drawCatch(ctx, f.kind, HOOK_X - f.dir * 4, hookY + 2 + tug, f.dir)
    drawPlate(ctx, HOOK_X - 32, ICE_Y - 27, '!', C.yellow, false)
  }
  if (s.hooked) drawCatch(ctx, s.hooked, HOOK_X, hookY + 5, 1)

  if (s.popup) {
    const points = KINDS[s.popup.kind].points
    if (points > 0) drawPlate(ctx, HOOK_X, 12, String(points), s.popup.kind === 'golden' ? C.yellow : C.lime, true)
    else drawPlate(ctx, HOOK_X, 12, 'A BOOT', C.soft, false)
  }
}

export const pipsFishing: GameDef<FishingState> = {
  id: 'pips-fishing',
  name: "Pip's Fishing",
  blurb: 'A quiet day on the ice. Catch what swims by.',
  howTo:
    'Move the hook with the up and down arrows or W and S, or tap the water. When something nibbles, press Space or Enter (or tap) and Pip reels it in. Deeper fish are worth more. No rush: the day lasts 90 seconds.',
  width: WIDTH,
  height: HEIGHT,
  create: createFishing,
  update: updateFishing,
  draw: drawFishing,
  score: (s) => s.score,
  isOver: (s) => s.over,
  events: (s) => s.events,
  hud: (s) => [
    { label: 'SCORE', value: String(s.score) },
    { label: 'FISH', value: String(s.caught) },
    { label: 'TIME', value: String(Math.ceil(s.timeLeft / 1000)) },
  ],
  touch: [
    [
      { control: 'up', label: '▲', ariaLabel: 'Hook up' },
      { control: 'action', label: 'REEL', ariaLabel: 'Reel it in' },
      { control: 'down', label: '▼', ariaLabel: 'Hook down' },
    ],
  ],
  tips: FISHING_TIPS,
}
