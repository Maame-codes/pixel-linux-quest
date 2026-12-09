// Pip's wardrobe: hats and scarves for Pip, each unlocked by a badge (the
// supporter hat by a supporter code, see supporter.ts). The
// player picks one on the badges page, and Pip wears it wherever the <Pip>
// component is drawn. Purely for fun: nothing here changes a level.
//
// Every item is original pixel art on Pip's own 16x16 grid, in the Sweetie
// 16 palette. Hats may use up to 3 rows above Pip's head (y -3 to -1).

import { useSyncExternalStore } from 'react'

import { WORLDS } from '../content/worlds'
import { badges, SECRET_BADGES, secretBadges, type Progress } from './progress'
import { onSavedDataChanged } from './savedData'
import { isSupporter } from './supporter'

/** One rectangle of pixels: x, y, width, height, colour. */
export type WearRect = readonly [x: number, y: number, w: number, h: number, fill: string]

export type WardrobeUnlock = { by: 'world'; world: number } | { by: 'secret'; id: string } | { by: 'code' }

export type WardrobeItem = {
  id: string
  name: string
  kind: 'hat' | 'scarf'
  /** The badge that unlocks it, or 'code' for the supporter code. */
  unlock: WardrobeUnlock
  /** Drawn over Pip, in this order. */
  pixels: readonly WearRect[]
}

const BLUE = '#3b5dc9'
const SKY = '#41a6f6'
const CYAN = '#73eff7'
const WHITE = '#f4f4f4'
const YELLOW = '#ffcd75'
const ORANGE = '#ef7d57'
const LIME = '#a7f070'
const GREEN = '#38b764'

export const WARDROBE: readonly WardrobeItem[] = [
  {
    // A knitted hat with a dotted band and a bobble on top.
    id: 'bobble-hat',
    name: 'Bobble hat',
    kind: 'hat',
    unlock: { by: 'world', world: 1 },
    pixels: [
      [7, -3, 2, 1, YELLOW],
      [5, -2, 6, 1, SKY],
      [4, -1, 8, 1, SKY],
      [5, -1, 1, 1, WHITE],
      [7, -1, 1, 1, WHITE],
      [9, -1, 1, 1, WHITE],
      [4, 0, 8, 1, BLUE],
    ],
  },
  {
    // A hard hat with a lamp on the front, for dark caves.
    id: 'cave-helmet',
    name: 'Cave helmet',
    kind: 'hat',
    unlock: { by: 'world', world: 2 },
    pixels: [
      [5, -2, 6, 1, YELLOW],
      [4, -1, 8, 1, YELLOW],
      [7, -2, 2, 2, CYAN],
      [7, -2, 1, 1, WHITE],
      [3, 0, 10, 1, ORANGE],
    ],
  },
  {
    // A striped scarf with one end hanging down.
    id: 'forest-scarf',
    name: 'Forest scarf',
    kind: 'scarf',
    unlock: { by: 'world', world: 3 },
    pixels: [
      [3, 7, 10, 1, GREEN],
      [4, 7, 1, 1, LIME],
      [6, 7, 1, 1, LIME],
      [8, 7, 1, 1, LIME],
      [10, 8, 2, 2, GREEN],
      [10, 9, 2, 1, LIME],
      [10, 10, 2, 1, GREEN],
    ],
  },
  {
    // A cone hat with a stripe and a pom-pom.
    id: 'party-hat',
    name: 'Party hat',
    kind: 'hat',
    unlock: { by: 'secret', id: 'chaos-penguin' },
    pixels: [
      [8, -3, 1, 1, YELLOW],
      [7, -2, 2, 1, ORANGE],
      [6, -1, 4, 1, YELLOW],
      [5, 0, 6, 1, ORANGE],
    ],
  },
  {
    // A tall green hat with a pale brim and a heart on the front.
    id: 'supporter-hat',
    name: 'Supporter hat',
    kind: 'hat',
    unlock: { by: 'code' },
    pixels: [
      [4, -3, 8, 3, GREEN],
      [3, 0, 10, 1, LIME],
      [5, -3, 2, 1, ORANGE],
      [9, -3, 2, 1, ORANGE],
      [5, -2, 6, 1, ORANGE],
      [6, -1, 4, 1, ORANGE],
      [7, 0, 2, 1, ORANGE],
    ],
  },
]

export function getWardrobeItem(id: string | null | undefined): WardrobeItem | undefined {
  return id ? WARDROBE.find((item) => item.id === id) : undefined
}

/** Has the player earned the badge that unlocks this item? */
export function isItemUnlocked(item: WardrobeItem, progress: Progress): boolean {
  const { unlock } = item
  if (unlock.by === 'code') return isSupporter()
  if (unlock.by === 'world') return badges(progress).some((b) => b.world === unlock.world && b.earned)
  return secretBadges(progress).some((b) => b.id === unlock.id && b.earned)
}

/** Does this item belong to a secret badge the player has not found? Then its name stays hidden too. */
export function isItemSecret(item: WardrobeItem, progress: Progress): boolean {
  return item.unlock.by === 'secret' && !isItemUnlocked(item, progress)
}

/** How to unlock an item, for the picker. A secret badge is not named. */
export function unlockText(item: WardrobeItem): string {
  const { unlock } = item
  if (unlock.by === 'secret') return 'Unlocked by a secret badge.'
  if (unlock.by === 'code') return 'Unlocked with a supporter code.'
  const world = WORLDS.find((w) => w.num === unlock.world)
  return `Earn the ${world?.name ?? `World ${unlock.world}`} badge to unlock it.`
}

// ---- The choice, saved in this browser --------------------------------------

const KEY = 'plq.wardrobe'
const VERSION = 1
const listeners = new Set<() => void>()

/** The id of the item Pip is wearing, or null. Read from storage each time, so it is never stale. */
export function loadWearing(): string | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { version?: unknown; wearing?: unknown } | null
    if (!parsed || parsed.version !== VERSION || typeof parsed.wearing !== 'string') return null
    return getWardrobeItem(parsed.wearing) ? parsed.wearing : null
  } catch {
    return null
  }
}

/**
 * Put an item on Pip (or nothing, with null). An item that is still locked
 * is refused. Returns whether the choice was taken.
 */
export function chooseWearing(id: string | null, progress: Progress): boolean {
  const item = getWardrobeItem(id)
  if (id !== null && (!item || !isItemUnlocked(item, progress))) return false
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, wearing: id }))
  } catch {
    // Storage blocked: the choice cannot be kept.
    return false
  }
  listeners.forEach((listener) => listener())
  return true
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // Saved data cleared, or replaced by a save code: look again.
  const stop = onSavedDataChanged(listener)
  return () => {
    listeners.delete(listener)
    stop()
  }
}

/** React hook: the id of the item Pip is wearing, or null. Every Pip on the page follows it. */
export function useWearing(): string | null {
  return useSyncExternalStore(subscribe, loadWearing)
}

/** The ids of secret badges, so tests can check every secret item points at a real one. */
export const SECRET_BADGE_IDS: readonly string[] = SECRET_BADGES.map((b) => b.id)
