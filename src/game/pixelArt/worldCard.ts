// The WORLD COMPLETE card: pixel art drawn on a PixelCanvas, then painted onto
// an HTML canvas at CARD_SCALE with the text in Pixelify Sans on top.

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
  { x: 64, y: 21, w: 134, h: 52 }, // world, name, XP and date
]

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
  cv.rect(0, 0, CARD_W, CARD_H, C.deep)
  cv.rect(2, 2, CARD_W - 4, FOOTER_Y - 2, C.bg)

  // Stars, kept clear of the text.
  for (let n = 0; n < 70; n++) {
    const x = 3 + Math.floor(rand() * (CARD_W - 6))
    const y = 3 + Math.floor(rand() * (GROUND_Y - 14))
    if (inTextArea(x, y)) continue
    cv.pix(x, y, rand() < 0.2 ? C.yellow : rand() < 0.5 ? C.soft : C.slate)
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

  // A flag with the world number, planted next to Pip.
  cv.rect(POLE_X, FLAG_Y, 1, GROUND_Y - FLAG_Y, C.grey)
  cv.rect(POLE_X - 1, FLAG_Y - 2, 3, 2, C.yellow)
  cv.rect(POLE_X - 14, FLAG_Y, 14, 10, C.yellow)
  cv.rect(POLE_X - 14, FLAG_Y + 9, 14, 1, C.orange)
  drawText(cv, POLE_X - 9, FLAG_Y + 2, String(world), C.deep)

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
}

export const CARD_FONT = '"Pixelify Sans", "Trebuchet MS", Verdana, sans-serif'
const FONT = CARD_FONT

/** Text in the pixel font, shrunk in steps of 8px (the font's grid) until it fits. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, size: number, maxWidth: number): void {
  let s = size
  ctx.font = `${s}px ${FONT}`
  while (s > 16 && ctx.measureText(text).width > maxWidth) {
    s -= 8
    ctx.font = `${s}px ${FONT}`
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
  ctx.font = `24px ${FONT}`
  ctx.fillStyle = C.cyan
  ctx.fillText(`WORLD ${text.world}`, left, 140)

  fitText(ctx, text.name.toUpperCase(), 40, maxWidth)
  shadowText(ctx, text.name.toUpperCase(), left, 176, C.white)

  ctx.font = `24px ${FONT}`
  ctx.fillStyle = C.grey
  ctx.fillText('XP EARNED', left, 248)
  ctx.font = `40px ${FONT}`
  ctx.fillStyle = C.lime
  ctx.fillText(`${text.xp} XP`, left, 280)

  ctx.font = `24px ${FONT}`
  ctx.fillStyle = C.grey
  ctx.fillText('FINISHED', left, 352)
  ctx.font = `32px ${FONT}`
  ctx.fillStyle = C.yellow
  ctx.fillText(text.date, left, 384)

  ctx.textAlign = 'center'
  ctx.font = `24px ${FONT}`
  ctx.fillStyle = C.grey
  ctx.fillText('PIXEL LINUX QUEST', centre, FOOTER_Y * s + (CARD_H - FOOTER_Y) * s / 2 - 12)
}
