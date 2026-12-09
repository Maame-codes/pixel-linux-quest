// The supporter code: a small thank you. A supporter gets a code from the
// maintainer, types it into Pip's wardrobe and the supporter hat unlocks.
//
// This keeps honest people honest. It is NOT a lock. The site is static and
// its source is public, so nothing here can be truly secret: anyone who reads
// the code can set the saved flag by hand. Only the SHA-256 hash of the code
// is kept in the source, so the code itself is not written down anywhere in
// the repository. Never put the code in a test, a comment or a commit.
//
// To change the code, put the hash of the new one in SUPPORTER_CODE_HASH.
// This prints the hash (the code is upper-cased, spaces and hyphens dropped):
//
//   node -e "console.log(require('crypto').createHash('sha256').update(process.argv[1].toUpperCase().replace(/[\s-]/g,'')).digest('hex'))" "NEW-CODE-HERE"
//
// Nothing a player types here is saved or sent anywhere: only "unlocked".

import { useSyncExternalStore } from 'react'

import { onSavedDataChanged } from './savedData'

/** SHA-256 (hex) of the supporter code, after `normaliseCode`. */
export const SUPPORTER_CODE_HASH = '17051bc2f0c68111382822aa4ad02b480f4a6ccdc9107e76aec0a6f2ba3de666'

/** A code as it is compared: upper case, with no spaces and no hyphens. */
export function normaliseCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '')
}

/** SHA-256 of a text, as 64 hex characters, with the Web Crypto API. */
export async function sha256Hex(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

export type CodeCheck = 'right' | 'wrong' | 'empty' | 'unavailable'

/**
 * Check a typed code against a hash (the shipped one unless a test gives its
 * own). 'unavailable' means this browser has no Web Crypto here, which
 * happens on a page that is not served over https.
 */
export async function checkSupporterCode(input: string, expectedHash: string = SUPPORTER_CODE_HASH): Promise<CodeCheck> {
  const code = normaliseCode(input)
  if (code === '') return 'empty'
  try {
    return (await sha256Hex(code)) === expectedHash.toLowerCase() ? 'right' : 'wrong'
  } catch {
    return 'unavailable'
  }
}

// ---- Unlocked or not, saved in this browser ---------------------------------

const KEY = 'plq.supporter'
const VERSION = 1
const listeners = new Set<() => void>()

/** Has the supporter hat been unlocked in this browser? Read from storage each time. */
export function isSupporter(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { version?: unknown; unlocked?: unknown } | null
    return !!parsed && parsed.version === VERSION && parsed.unlocked === true
  } catch {
    return false
  }
}

/** Remember that the code was right. Returns false when the browser refuses to save. */
export function saveSupporter(): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, unlocked: true }))
  } catch {
    return false
  }
  listeners.forEach((listener) => listener())
  return true
}

/** Check a typed code and, when it is right, unlock the supporter hat. */
export async function redeemSupporterCode(input: string, expectedHash: string = SUPPORTER_CODE_HASH): Promise<CodeCheck> {
  const result = await checkSupporterCode(input, expectedHash)
  if (result === 'right' && !saveSupporter()) return 'unavailable'
  return result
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

/** React hook: whether the supporter hat is unlocked. */
export function useSupporter(): boolean {
  return useSyncExternalStore(subscribe, isSupporter)
}
