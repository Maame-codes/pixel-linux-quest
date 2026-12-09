// Save codes: all the data this site keeps in the browser (every localStorage
// key that starts with "plq.") packed into one line of text, so a player can
// move to another browser or keep a backup. Nothing is sent anywhere: the
// player copies the code and pastes it in themselves.
//
// A code looks like  PLQ1.<data>.<check>
//   PLQ1     the format and its version
//   <data>   the saved keys as JSON, in URL-safe base64 (UTF-8)
//   <check>  a checksum of <data>, so a code that was cut short or changed
//            by accident is refused instead of half loaded
// The checksum guards against damage, not against cheating: the data is the
// player's own, and every part of the site still checks what it loads.

import { PROGRESS_VERSION, storedVersion } from './progress'

const PREFIX = 'plq.'
const FORMAT = 'PLQ'
export const SAVE_CODE_VERSION = 1
/** Far above any real save (a full one is about 1,000 characters). */
const MAX_CODE_LENGTH = 200_000

/** Saved keys and their raw values, exactly as they sit in localStorage. */
export type SavedData = Record<string, string>

export type SaveCodeProblem = 'empty' | 'not-a-code' | 'newer-version' | 'damaged'

export type SaveCodeResult = { ok: true; data: SavedData } | { ok: false; problem: SaveCodeProblem }

/** What to tell the player for each problem. Nothing has been changed in any of these cases. */
export const PROBLEM_TEXT: Record<SaveCodeProblem, string> = {
  empty: 'Paste your save code in the box first.',
  'not-a-code':
    'That does not look like a save code. A save code starts with PLQ1. Nothing was changed.',
  'newer-version':
    'This save code was made by a newer version of Pixel Linux Quest. Reload this page to update, then try again. Nothing was changed.',
  damaged:
    'This save code is damaged or part of it is missing. Copy the whole code and try again. Nothing was changed.',
}

/** FNV-1a, 32 bit, as 8 hex digits. */
export function checksum(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function toBase64Url(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(data: string): string {
  const binary = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

/** Pack saved data into a save code. */
export function makeSaveCode(data: SavedData): string {
  const sorted: SavedData = {}
  for (const key of Object.keys(data).sort()) sorted[key] = data[key]
  const payload = toBase64Url(JSON.stringify(sorted))
  return `${FORMAT}${SAVE_CODE_VERSION}.${payload}.${checksum(payload)}`
}

/** Check a pasted save code and unpack it. Never throws, and changes nothing. */
export function readSaveCode(input: string): SaveCodeResult {
  // Chat apps and emails like to wrap long lines, so spaces and line breaks are dropped.
  const code = input.replace(/\s+/g, '')
  if (!code) return { ok: false, problem: 'empty' }
  if (code.length > MAX_CODE_LENGTH) return { ok: false, problem: 'damaged' }

  const start = /^PLQ(\d+)\./i.exec(code)
  if (!start) return { ok: false, problem: 'not-a-code' }
  if (Number(start[1]) > SAVE_CODE_VERSION) return { ok: false, problem: 'newer-version' }
  if (Number(start[1]) !== SAVE_CODE_VERSION) return { ok: false, problem: 'damaged' }

  const parts = code.split('.')
  if (parts.length !== 3) return { ok: false, problem: 'damaged' }
  const [, payload, check] = parts
  if (!/^[A-Za-z0-9_-]+$/.test(payload) || checksum(payload) !== check.toLowerCase()) {
    return { ok: false, problem: 'damaged' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(fromBase64Url(payload))
  } catch {
    return { ok: false, problem: 'damaged' }
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { ok: false, problem: 'damaged' }

  // Only this site's own keys, and only text values, ever reach localStorage.
  const data: SavedData = {}
  for (const [key, value] of Object.entries(parsed)) {
    if (!key.startsWith(PREFIX) || key.length <= PREFIX.length || typeof value !== 'string') {
      return { ok: false, problem: 'damaged' }
    }
    data[key] = value
  }
  // Progress saved by a newer version of the site: this one could not read it, and loading it would lose it.
  if ((storedVersion(data['plq.progress']) ?? 0) > PROGRESS_VERSION) return { ok: false, problem: 'newer-version' }
  return { ok: true, data }
}

/** How many levels a save has cleared, for the confirm step. 0 when it holds no progress. */
export function levelsClearedIn(data: SavedData): number {
  try {
    const progress = JSON.parse(data['plq.progress'] ?? 'null') as { completed?: unknown } | null
    const completed = progress?.completed
    return completed && typeof completed === 'object' ? Object.keys(completed).length : 0
  } catch {
    return 0
  }
}
