import { nextRandom, randomInt } from '../arcade/random'

// The confetti on the level clear screen, as data. Everything comes from a
// seed, so the same level clear always draws the same confetti and nothing is
// random while React renders. LevelClear draws the pieces and CSS moves them.
//
// Two kinds of piece:
// - "rest" pieces fall a short way and stay in the strip above the heading.
//   They are the still celebration: with animations off they are simply there.
// - "fall" pieces drop through the whole banner once and are gone. With
//   animations off they are never shown.

/** Sweetie 16 colours (the names of the tokens in tokens.css). */
export const CONFETTI_COLOURS = ['yellow', 'orange', 'lime', 'cyan', 'sky', 'white'] as const
export type ConfettiColour = (typeof CONFETTI_COLOURS)[number]

export type ConfettiPiece = {
  kind: 'rest' | 'fall'
  /** Left edge, in percent of the banner's width (never past 96). */
  left: number
  /** Where a rest piece stays, in px from the top of the banner. 0 for a fall piece. */
  top: number
  /** Side of the square, in px. */
  size: 6 | 8
  colour: ConfettiColour
  /** Wait before it starts to fall, in ms. */
  delayMs: number
  /** How long the fall takes, in ms. */
  durationMs: number
}

export const REST_PIECES = 10
export const FALL_PIECES = 18

/** The strip under the green bar where rest pieces stay (px from the top). */
export const REST_STRIP = { from: 6, to: 28 } as const

/** Pieces never start further right than this, so they stay inside the banner. */
const MAX_LEFT = 96

/** A stable seed from any text (FNV-1a), e.g. the level's clear message. */
export function seedFromText(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

/**
 * The pieces for one level clear. Each kind is spread over equal slots across
 * the width, with a random place inside its slot, so pieces never clump.
 */
export function confettiLayout(seed: number, rest = REST_PIECES, fall = FALL_PIECES): ConfettiPiece[] {
  let s = seed >>> 0
  const pieces: ConfettiPiece[] = []

  function next(): number {
    const [r, n] = nextRandom(s)
    s = n
    return r
  }
  function int(n: number): number {
    const [r, nextSeed] = randomInt(s, n)
    s = nextSeed
    return r
  }

  function add(kind: ConfettiPiece['kind'], index: number, count: number): void {
    const slot = MAX_LEFT / count
    const size = int(2) === 0 ? 6 : 8
    const left = round1(Math.min(MAX_LEFT, (index + next()) * slot))
    const colour = CONFETTI_COLOURS[int(CONFETTI_COLOURS.length)]
    if (kind === 'rest') {
      const room = REST_STRIP.to - REST_STRIP.from - size
      pieces.push({
        kind,
        left,
        top: REST_STRIP.from + int(room + 1),
        size,
        colour,
        delayMs: int(7) * 100,
        durationMs: 600,
      })
    } else {
      pieces.push({
        kind,
        left,
        top: 0,
        size,
        colour,
        delayMs: int(13) * 100,
        durationMs: 1600 + int(5) * 200,
      })
    }
  }

  for (let i = 0; i < rest; i++) add('rest', i, rest)
  for (let i = 0; i < fall; i++) add('fall', i, fall)
  return pieces
}
