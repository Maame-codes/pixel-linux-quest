// The certificate of completion: a framed pixel art card with Pip and a
// medal, painted onto an HTML canvas at CARD_SCALE with the text on top.
// The saved PNG is 1200x630, like the WORLD COMPLETE card.

import { PixelCanvas, type Legend, type SpriteRows } from './canvas'
import { C } from './palette'
import { PIP, PIP_LEGEND } from './sprites'
import { CARD_FONT, CARD_H, CARD_SCALE, CARD_W, fitText, paintPixels, shadowText } from './worldCard'

/** The bottom band, where the "not an exam" line and the site address go. */
const FOOTER_Y = 90
const FLOOR_Y = 80

function bigSprite(cv: PixelCanvas, x: number, y: number, rows: SpriteRows, legend: Legend, k: number): void {
  rows.forEach((row, j) => {
    ;[...row].forEach((ch, i) => {
      const colour = legend[ch]
      if (colour) cv.rect(x + i * k, y + j * k, k, k, colour)
    })
  })
}

/** A tiny seeded random generator, so the certificate looks the same each time. */
function seeded(seed: number): () => number {
  let s = (seed * 9301 + 49297) % 233280
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/** The certificate's pixel art, without its text. */
export function certificateArt(): PixelCanvas {
  const cv = new PixelCanvas(CARD_W, CARD_H)
  const rand = seeded(7)

  // A dark edge, a yellow frame with an orange inner line, then the night sky.
  cv.rect(0, 0, CARD_W, CARD_H, C.deep)
  cv.rect(2, 2, CARD_W - 4, CARD_H - 4, C.yellow)
  cv.rect(4, 4, CARD_W - 8, CARD_H - 8, C.orange)
  cv.rect(5, 5, CARD_W - 10, CARD_H - 10, C.bg)
  cv.rect(5, FOOTER_Y, CARD_W - 10, CARD_H - 5 - FOOTER_Y, C.deep)

  // Square studs in the corners of the frame.
  for (const [x, y] of [
    [2, 2],
    [CARD_W - 6, 2],
    [2, CARD_H - 6],
    [CARD_W - 6, CARD_H - 6],
  ]) {
    cv.rect(x, y, 4, 4, C.deep)
    cv.rect(x + 1, y + 1, 2, 2, C.yellow)
  }

  // A few stars down both sides, clear of the text in the middle.
  for (let n = 0; n < 40; n++) {
    const side = rand() < 0.5 ? 8 + Math.floor(rand() * 34) : CARD_W - 42 + Math.floor(rand() * 34)
    const y = 24 + Math.floor(rand() * 18)
    cv.pix(side, y, rand() < 0.3 ? C.yellow : C.slate)
  }

  // Pip on a small podium, bottom left.
  cv.rect(10, FLOOR_Y, 40, 2, C.sky)
  cv.rect(10, FLOOR_Y + 2, 40, FOOTER_Y - FLOOR_Y - 2, C.blue)
  bigSprite(cv, 14, FLOOR_Y - PIP.length * 2, PIP, PIP_LEGEND, 2)

  // A medal on a ribbon, bottom right.
  const mx = CARD_W - 32
  const my = 52
  cv.rect(mx + 3, my, 4, 10, C.sky)
  cv.rect(mx + 9, my, 4, 10, C.blue)
  cv.rect(mx + 2, my + 10, 12, 14, C.orange)
  cv.rect(mx, my + 12, 16, 10, C.orange)
  cv.rect(mx + 3, my + 11, 10, 12, C.yellow)
  cv.rect(mx + 1, my + 13, 14, 8, C.yellow)
  // A tick on the medal.
  cv.rect(mx + 4, my + 17, 2, 2, C.deep)
  cv.rect(mx + 6, my + 19, 2, 2, C.deep)
  cv.rect(mx + 8, my + 17, 2, 2, C.deep)
  cv.rect(mx + 10, my + 15, 2, 2, C.deep)
  return cv
}

/** What drawCertificate writes on the certificate. */
export type CertificateText = {
  /** Empty shows a placeholder line. */
  name: string
  worlds: { num: number; name: string }[]
  date: string
  /** The site address, without "https://". */
  site: string
}

/** Draw the whole certificate at CARD_SCALE: pixel art, then the text. */
export function drawCertificate(ctx: CanvasRenderingContext2D, text: CertificateText): void {
  const s = CARD_SCALE
  ctx.imageSmoothingEnabled = false
  paintPixels(ctx, certificateArt(), s)

  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  const centre = (CARD_W * s) / 2
  const wide = (CARD_W - 24) * s
  /** Between Pip and the medal. */
  const middle = (CARD_W - 112) * s

  fitText(ctx, 'CERTIFICATE OF COMPLETION', 40, wide)
  shadowText(ctx, 'CERTIFICATE OF COMPLETION', centre, 52, C.yellow)

  ctx.font = `700 16px ${CARD_FONT}`
  ctx.fillStyle = C.grey
  ctx.fillText('THIS CERTIFIES THAT', centre, 122)

  const name = text.name.trim()
  fitText(ctx, name || 'YOUR NAME', 40, wide)
  if (name) shadowText(ctx, name, centre, 156, C.white)
  else {
    ctx.fillStyle = C.slate
    ctx.fillText('YOUR NAME', centre, 156)
  }

  ctx.font = `700 16px ${CARD_FONT}`
  ctx.fillStyle = C.soft
  ctx.fillText('FINISHED EVERY WORLD OF PIXEL LINUX QUEST', centre, 222)

  // One line per world. Up to six fit between here and the date.
  const step = text.worlds.length > 4 ? 30 : 36
  const lines = text.worlds.map((world) => `WORLD ${world.num}  ${world.name.toUpperCase()}`)
  // Every line in the same size: the one that fits the longest.
  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), '')
  fitText(ctx, longest, 24, middle)
  lines.forEach((line, i) => {
    ctx.fillStyle = i % 2 === 0 ? C.cyan : C.lime
    ctx.fillText(line, centre, 268 + i * step)
  })

  ctx.font = `700 24px ${CARD_FONT}`
  ctx.fillStyle = C.yellow
  ctx.fillText(text.date, centre, 492)

  ctx.font = `700 16px ${CARD_FONT}`
  ctx.fillStyle = C.soft
  ctx.fillText('A CERTIFICATE OF COMPLETION, NOT AN EXAM', centre, FOOTER_Y * s + 12)
  ctx.fillStyle = C.grey
  ctx.fillText(text.site.toUpperCase(), centre, FOOTER_Y * s + 38)
}
