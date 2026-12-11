// "Clear my saved data": everything this site keeps lives in this browser's
// localStorage under keys that start with "plq." (progress, high scores,
// settings, weak spots, the daily streak in plq.daily, map choice, last
// page). Nothing is sent anywhere. A save code (saveCode.ts) carries the same
// keys to another browser.

import { reloadSettings } from '../arcade/settings'
import { clearAllLevelPlaces } from './levelPlace'
import { clearAllSnapshots } from './levelSnapshots'
import { resetNudgeClock } from './nudgeClock'
import { makeSaveCode, readSaveCode, type SaveCodeProblem, type SavedData } from './saveCode'

const PREFIX = 'plq.'
const listeners = new Set<() => void>()

/** Every key this site saved, with its raw value. Empty when storage is blocked. */
export function readSavedData(): SavedData {
  const data: SavedData = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      const value = key?.startsWith(PREFIX) ? localStorage.getItem(key) : null
      if (key && value !== null) data[key] = value
    }
  } catch {
    // Storage blocked: nothing is saved.
  }
  return data
}

/** Reset what is held in memory, then tell open pages to load again. */
function afterChange(): void {
  clearAllSnapshots()
  clearAllLevelPlaces()
  resetNudgeClock()
  reloadSettings()
  listeners.forEach((l) => l())
}

/** Delete every key this site saved, and reset what is held in memory. */
export function clearSavedData(): void {
  try {
    Object.keys(readSavedData()).forEach((key) => localStorage.removeItem(key))
  } catch {
    // Storage blocked: there was nothing saved to clear.
  }
  afterChange()
}

/** A save code holding everything this site has saved in this browser. */
export function exportSaveCode(): string {
  return makeSaveCode(readSavedData())
}

export type ImportOutcome = { ok: true } | { ok: false; problem: SaveCodeProblem | 'storage' }

/**
 * Replace everything saved in this browser with what a save code holds.
 * A code that does not check out changes nothing. If the browser refuses to
 * save part way (storage full or blocked), the old data is put back.
 */
export function importSaveCode(code: string): ImportOutcome {
  const read = readSaveCode(code)
  if (!read.ok) return read
  const before = readSavedData()
  try {
    Object.keys(before).forEach((key) => localStorage.removeItem(key))
    for (const [key, value] of Object.entries(read.data)) localStorage.setItem(key, value)
  } catch {
    try {
      Object.keys(read.data).forEach((key) => localStorage.removeItem(key))
      for (const [key, value] of Object.entries(before)) localStorage.setItem(key, value)
    } catch {
      // Storage is blocked altogether, so nothing was saved before either.
    }
    return { ok: false, problem: 'storage' }
  }
  afterChange()
  return { ok: true }
}

/**
 * Run `listener` after saved data is cleared or replaced by a save code, so
 * a page can load its data again. Returns an unsubscribe function.
 */
export function onSavedDataChanged(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
