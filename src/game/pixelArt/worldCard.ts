// The WORLD COMPLETE card: pixel art drawn on a PixelCanvas, then painted onto
// an HTML canvas at CARD_SCALE with the text in Chakra Petch on top.

import { ICON_COLOURS, ICONS } from '../../components/iconData'
import { getWorld } from '../../content/worlds'
import { PixelCanvas, type Legend, type SpriteRows } from './canvas'
import { drawText } from './font'
import { C } from './palette'
import { PIP, PIP_LEGEND } from './sprites'

/** Card size in art pixels. */
export const CARD_W = 200
export const CARD_H = 105
/** Screen pixels per art pixel: the saved PNG is 1200x630. */
export const CARD_SCALE = 6

/** The bottom band, under the ground, where the site name goes. */
const GROUND_Y = 78
const FOOTER_Y = 92
/** Pip is drawn at double size, feet on the ground. */
const PIP_X = 28
const PIP_Y = GROUND_Y - PIP.length * 2
const POLE_X = 20
const FLAG_Y = 40

type Theme = { top: string; ground: string; tuft: string }

/** Ground colours for each world, all from Sweetie 16. */
const THEMES: Readonly<Record<number, Theme>> = {
  1: { top: C.yellow, ground: C.orange, tuft: C.sky }, // Penguin Island: sand and sea
  2: { top: C.slate, ground: C.panel, tuft: C.cyan }, // Command Caves: rock and crystals
  3: { top: C.lime, ground: C.green, tuft: C.teal }, // File Forest: grass
  4: { top: C.white, ground: C.grey, tuft: C.sky }, // Process Peaks: snow
  5: { top: C.cyan, ground: C.sky, tuft: C.white }, // Text Tundra: ice
  6: { top: C.grey, ground: C.slate, tuft: C.purple }, // Script Castle: stone
}

/** A tiny seeded random generator, so every world's card looks the same each time. */
function seeded(seed: number): () => number {
  let s = (seed * 9301 + 49297) % 233280
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/** Where the text goes (in art pixels): no stars or confetti there. */
const TEXT_AREAS = [
  { x: 36, y: 5, w: 128, h: 14 }, // WORLD COMPLETE
  { x: 64, y: 21, w: 134, h: 19 }, // world and name, the full width
  { x: 64, y: 40, w: 84, h: 33 }, // player, XP and date, left of the landmark
]

/** The text column under the world name ends here; the world's landmark stands to its right. */
const LANDMARK_X = 150

/** A triangle standing on baseY: `half` wide each side of cx, `h` tall, with an optional cap in another colour. */
function peak(
  cv: PixelCanvas,
  cx: number,
  baseY: number,
  half: number,
  h: number,
  colour: string,
  capRows = 0,
  cap: string = colour,
): void {
  for (let i = 0; i < h; i++) {
    const w = Math.floor((i * half) / h) + 1
    cv.rect(cx - w, baseY - h + i, w * 2, 1, i < capRows ? cap : colour)
  }
}

/** A disc, or with `half` only its top half, standing on cy. */
function disc(cv: PixelCanvas, cx: number, cy: number, r: number, colour: string, half = false): void {
  for (let y = -r; y < (half ? 0 : r); y++) {
    const w = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2))
    cv.rect(cx - w, cy + y, w * 2, 1, colour)
  }
}

/** A pine tree in three tiers; k is its size, 1 to 3. */
function pine(cv: PixelCanvas, cx: number, baseY: number, k: number): void {
  cv.rect(cx - 1, baseY - 4, 2, 4, C.red)
  peak(cv, cx, baseY - 4, 4 + k * 2, 5 + k * 2, C.teal)
  peak(cv, cx, baseY - 7 - k * 2, 3 + k * 2, 5 + k * 2, C.green)
  peak(cv, cx, baseY - 10 - k * 4, 2 + k, 4 + k * 2, C.green, 2 + k, C.lime)
}

/** One landmark for each world, on the ground to the right of the text. Original art, no logos. */
const LANDMARKS: Readonly<Record<number, (cv: PixelCanvas) => void>> = {
  // Penguin Island: a palm tree, a low moon and the sea.
  1: (cv) => {
    cv.rect(2, GROUND_Y + 8, CARD_W - 4, FOOTER_Y - GROUND_Y - 8, C.blue)
    for (let x = 6; x < CARD_W - 8; x += 17) cv.rect(x + ((x * 7) % 5), GROUND_Y + 9 + ((x * 3) % 4), 4, 1, C.sky)
    disc(cv, 159, 54, 5, C.yellow)
    const trunk = [176, 176, 177, 177, 178, 178, 179, 179, 179, 180, 180, 180]
    trunk.forEach((x, i) => cv.rect(x, 54 + i * 2, 3, 2, i % 2 ? C.red : C.orange))
    // Fronds, drooping to both sides.
    cv.rect(169, 50, 9, 2, C.green).rect(165, 52, 6, 2, C.green).rect(163, 54, 3, 3, C.green)
    cv.rect(177, 50, 9, 2, C.green).rect(184, 52, 6, 2, C.green).rect(189, 54, 3, 3, C.green)
    cv.rect(171, 47, 6, 2, C.lime).rect(168, 45, 4, 2, C.lime)
    cv.rect(178, 47, 6, 2, C.lime).rect(183, 45, 4, 2, C.lime)
    cv.rect(175, 48, 4, 4, C.green)
    cv.rect(175, 53, 2, 2, C.orange).rect(179, 53, 2, 2, C.orange)
  },
  // Command Caves: a rock with a lit cave mouth, and crystals.
  2: (cv) => {
    const cx = 174
    for (let i = 0; i < 32; i++) {
      const half = Math.min(21, 7 + Math.floor(i * 0.8))
      cv.rect(cx - half, GROUND_Y - 32 + i, half * 2, 1, C.slate)
      cv.rect(cx + half - 4, GROUND_Y - 32 + i, 4, 1, C.panel)
      if (i < 2) cv.rect(cx - half, GROUND_Y - 32 + i, half * 2 - 4, 1, C.grey)
    }
    cv.rect(cx - 14, GROUND_Y - 20, 5, 1, C.grey).rect(cx + 6, GROUND_Y - 26, 6, 1, C.grey)
    for (let i = 0; i < 20; i++) {
      const half = Math.min(9, 3 + i)
      cv.rect(cx - half, GROUND_Y - 20 + i, half * 2, 1, i < 2 ? C.purple : C.deep)
    }
    // A lantern inside.
    cv.rect(cx - 2, GROUND_Y - 10, 4, 1, C.orange)
    cv.rect(cx - 1, GROUND_Y - 9, 2, 3, C.yellow).rect(cx - 1, GROUND_Y - 6, 2, 1, C.orange)
    peak(cv, 154, GROUND_Y, 2, 7, C.cyan)
    peak(cv, 158, GROUND_Y, 2, 4, C.sky)
    peak(cv, 195, GROUND_Y, 2, 6, C.cyan)
  },
  // File Forest: three pines.
  3: (cv) => {
    pine(cv, 157, GROUND_Y, 1)
    pine(cv, 188, GROUND_Y, 2)
    pine(cv, 172, GROUND_Y, 3)
  },
  // Process Peaks: two mountains with snow on top.
  4: (cv) => {
    peak(cv, 184, GROUND_Y, 13, 24, C.slate, 6, C.white)
    peak(cv, 167, GROUND_Y, 16, 34, C.red, 9, C.white)
  },
  // Text Tundra: a snow house and falling snow.
  5: (cv) => {
    disc(cv, 172, GROUND_Y, 16, C.white, true)
    for (let y = GROUND_Y - 12; y < GROUND_Y; y += 4) {
      for (let x = 154; x < 190; x++) if (cv.get(x, y) === C.white) cv.pix(x, y, C.grey)
    }
    disc(cv, 172, GROUND_Y, 6, C.grey, true)
    disc(cv, 172, GROUND_Y, 5, C.deep, true)
    for (const [x, y] of [[156, 46], [166, 52], [180, 44], [190, 54], [193, 68], [152, 64]]) {
      cv.rect(x - 1, y, 3, 1, C.white).rect(x, y - 1, 1, 3, C.white)
    }
  },
  // Script Castle: two towers, a wall and a gate.
  6: (cv) => {
    cv.rect(160, GROUND_Y - 20, 26, 20, C.yellow)
    for (let x = 164; x < 182; x += 4) cv.rect(x, GROUND_Y - 23, 2, 3, C.yellow)
    for (const x of [154, 182]) {
      cv.rect(x, GROUND_Y - 30, 9, 30, C.yellow)
      cv.rect(x + 7, GROUND_Y - 30, 2, 30, C.orange)
      for (let i = 0; i < 9; i += 3) cv.rect(x + i, GROUND_Y - 33, 2, 3, C.yellow)
      cv.rect(x + 3, GROUND_Y - 24, 2, 4, C.purple)
    }
    disc(cv, 173, GROUND_Y - 8, 4, C.purple, true)
    cv.rect(169, GROUND_Y - 8, 8, 8, C.purple)
    cv.rect(158, GROUND_Y - 38, 1, 5, C.grey).rect(159, GROUND_Y - 38, 5, 3, C.red)
  },
}

function inTextArea(x: number, y: number): boolean {
  return TEXT_AREAS.some((a) => x >= a.x - 1 && x < a.x + a.w + 1 && y >= a.y - 1 && y < a.y + a.h + 1)
}

/** Stamp a sprite with every pixel as a k x k block. */
function bigSprite(cv: PixelCanvas, x: number, y: number, rows: SpriteRows, legend: Legend, k: number): void {
  rows.forEach((row, j) => {
    ;[...row].forEach((ch, i) => {
      const colour = legend[ch]
      if (colour) cv.rect(x + i * k, y + j * k, k, k, colour)
    })
  })
}

/** The card's pixel art (no text but the world number on the flag). */
export function worldCardArt(world: number): PixelCanvas {
  const theme = THEMES[world] ?? THEMES[1]
  const rand = seeded(world)
  const cv = new PixelCanvas(CARD_W, CARD_H)

  // Frame and night sky.
  // The frame has a thin line in the world's colour.
  const colour = getWorld(world)?.color ?? C.yellow
  cv.rect(0, 0, CARD_W, CARD_H, C.deep)
  cv.rect(1, 1, CARD_W - 2, CARD_H - 2, colour)
  cv.rect(2, 2, CARD_W - 4, CARD_H - 4, C.deep)
  cv.rect(2, 2, CARD_W - 4, FOOTER_Y - 2, C.bg)

  // Stars, kept clear of the text.
  for (let n = 0; n < 70; n++) {
    const x = 3 + Math.floor(rand() * (CARD_W - 6))
    const y = 3 + Math.floor(rand() * (GROUND_Y - 14))
    if (inTextArea(x, y)) continue
    cv.pix(x, y, rand() < 0.2 ? C.yellow : rand() < 0.5 ? C.soft : C.slate)
  }

  // The world's icon on both sides of the heading.
  const icon = getWorld(world)?.icon
  if (icon) {
    cv.sprite(12, 6, ICONS[icon], ICON_COLOURS)
    cv.sprite(CARD_W - 24, 6, ICONS[icon], ICON_COLOURS)
  }

  // A round spotlight behind Pip, so the dark outline stands out from the night sky.
  const cx = 42
  const cy = 62
  const r = 21
  for (let y = cy - r; y < GROUND_Y; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) cv.pix(x, y, C.panel2)
    }
  }

  // Far hills on the horizon.
  let h = 3
  for (let x = 2; x < CARD_W - 2; x++) {
    if (rand() < 0.3) h = Math.max(1, Math.min(6, h + (rand() < 0.5 ? -1 : 1)))
    cv.rect(x, GROUND_Y - h, 1, h, C.panel2)
  }

  // Ground, with a few tufts.
  cv.rect(2, GROUND_Y, CARD_W - 4, 2, theme.top)
  cv.rect(2, GROUND_Y + 2, CARD_W - 4, FOOTER_Y - GROUND_Y - 2, theme.ground)
  for (let n = 0; n < 14; n++) {
    const x = 3 + Math.floor(rand() * (CARD_W - 8))
    const y = GROUND_Y + 4 + Math.floor(rand() * (FOOTER_Y - GROUND_Y - 6))
    cv.rect(x, y, 2, 1, theme.tuft)
  }

  // The world's landmark, right of the text.
  LANDMARKS[world]?.(cv)

  // A flag in the world's colour with the world number, planted next to Pip.
  cv.rect(POLE_X, FLAG_Y, 1, GROUND_Y - FLAG_Y, C.grey)
  cv.rect(POLE_X - 1, FLAG_Y - 2, 3, 2, C.yellow)
  cv.rect(POLE_X - 14, FLAG_Y, 14, 10, colour)
  cv.rect(POLE_X - 14, FLAG_Y + 9, 14, 1, C.deep)
  drawText(cv, POLE_X - 9, FLAG_Y + 2, String(world), colour === C.red ? C.white : C.deep)

  // Confetti above Pip.
  const confetti = [C.yellow, C.lime, C.cyan, C.orange, C.sky]
  for (let n = 0; n < 24; n++) {
    const x = 4 + Math.floor(rand() * 58)
    const y = 20 + Math.floor(rand() * 22)
    if (inTextArea(x, y)) continue
    cv.rect(x, y, 2, 1, confetti[n % confetti.length])
  }

  // Pip, twice the usual size.
  bigSprite(cv, PIP_X, PIP_Y, PIP, PIP_LEGEND, 2)
  return cv
}

/** Paint a pixel canvas onto a 2D context, each art pixel as a scale x scale square. */
export function paintPixels(ctx: CanvasRenderingContext2D, cv: PixelCanvas, scale: number): void {
  for (let y = 0; y < cv.height; y++) {
    let x = 0
    while (x < cv.width) {
      const colour = cv.get(x, y)
      const start = x
      while (x < cv.width && cv.get(x, y) === colour) x++
      if (colour) {
        ctx.fillStyle = colour
        ctx.fillRect(start * scale, y * scale, (x - start) * scale, scale)
      }
    }
  }
}

/** What drawWorldCard writes on the card. */
export type CardText = {
  world: number
  name: string
  xp: number
  date: string
  /** The player's name, if they typed one. */
  player?: string
}

export const CARD_FONT = '"Chakra Petch", "Trebuchet MS", Verdana, sans-serif'
const FONT = CARD_FONT

/** Text in the pixel font, shrunk in steps of 8px (the font's grid) until it fits. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, size: number, maxWidth: number): void {
  let s = size
  ctx.font = `700 ${s}px ${FONT}`
  while (s > 16 && ctx.measureText(text).width > maxWidth) {
    s -= 8
    ctx.font = `700 ${s}px ${FONT}`
  }
}

/** Write text with a hard drop shadow, like the site's headings. */
export function shadowText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string): void {
  ctx.fillStyle = C.deep
  ctx.fillText(text, x + 6, y + 6)
  ctx.fillStyle = colour
  ctx.fillText(text, x, y)
}

/** Draw the whole card at CARD_SCALE: pixel art, then the text. */
export function drawWorldCard(ctx: CanvasRenderingContext2D, text: CardText): void {
  const s = CARD_SCALE
  ctx.imageSmoothingEnabled = false
  paintPixels(ctx, worldCardArt(text.world), s)

  ctx.textBaseline = 'top'
  const centre = (CARD_W * s) / 2
  const left = 66 * s
  const maxWidth = (CARD_W - 70) * s

  ctx.textAlign = 'center'
  fitText(ctx, 'WORLD COMPLETE', 48, (CARD_W - 12) * s)
  shadowText(ctx, 'WORLD COMPLETE', centre, 44, C.yellow)

  ctx.textAlign = 'left'
  ctx.font = `700 24px ${FONT}`
  ctx.fillStyle = C.cyan
  ctx.fillText(`WORLD ${text.world}`, left, 140)

  fitText(ctx, text.name.toUpperCase(), 40, maxWidth)
  shadowText(ctx, text.name.toUpperCase(), left, 176, C.white)

  // Under the name the text keeps left of the landmark.
  const column = (LANDMARK_X - 68) * s
  const pair = (label: string, value: string, y: number, size: number, colour: string) => {
    ctx.font = `700 24px ${FONT}`
    ctx.fillStyle = C.grey
    ctx.fillText(label, left, y)
    fitText(ctx, value, size, column)
    ctx.fillStyle = colour
    ctx.fillText(value, left, y + (size > 32 ? 32 : 26), column)
  }
  const player = text.player?.trim()
  if (player) {
    // Three shorter rows, so the name fits in.
    pair('CLEARED BY', player, 232, 32, C.white)
    pair('XP EARNED', `${text.xp} XP`, 298, 32, C.lime)
    pair('FINISHED', text.date, 364, 32, C.yellow)
  } else {
    pair('XP EARNED', `${text.xp} XP`, 248, 40, C.lime)
    pair('FINISHED', text.date, 358, 32, C.yellow)
  }

  ctx.textAlign = 'center'
  ctx.font = `700 24px ${FONT}`
  ctx.fillStyle = C.grey
  ctx.fillText('PIXEL LINUX QUEST', centre, FOOTER_Y * s + (CARD_H - FOOTER_Y) * s / 2 - 12)
}
