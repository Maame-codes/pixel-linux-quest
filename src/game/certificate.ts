// The certificate of completion: earned by clearing every level of every
// released world. This file is the pure part (who has earned it, what it
// says, the LinkedIn link); pixelArt/certificate.ts draws it.
//
// The name the player types is kept in this browser only. It is never put
// in a link and never sent anywhere.

import { LEVELS, getLevelsByWorld } from '../content/levels'
import { DEFAULT_TRACK, worldsOfTrack } from '../content/tracks'
import { SITE_URL } from '../site'
import { clearedDate, isWorldCleared, worldClearedCount, type Progress } from './progress'
import { formatCardDate } from './worldCard'

/** The Pixel Linux Quest page on LinkedIn (its organization ID). */
export const LINKEDIN_ORGANIZATION_ID = '147080670'
export const ISSUER_NAME = 'Pixel Linux Quest'
/** What the certificate is called in a LinkedIn profile. */
export const CERTIFICATE_TITLE = 'Pixel Linux Quest, Certificate of Completion'
/** The line that says what this is, and what it is not. */
export const NOT_AN_EXAM =
  'This is a certificate of completion for a free, open source course. It is not an exam and not a professional qualification.'

export const MAX_NAME_LENGTH = 40

export type CertificateWorld = { num: number; name: string; cleared: number; total: number; done: boolean }

/** Every world that has levels, with how far the player is. */
export function releasedWorlds(p: Progress): CertificateWorld[] {
  return worldsOfTrack(DEFAULT_TRACK).filter((w) => getLevelsByWorld(w.num).length > 0).map((w) => ({
    num: w.num,
    name: w.name,
    cleared: worldClearedCount(p, w.num),
    total: getLevelsByWorld(w.num).length,
    done: isWorldCleared(p, w.num),
  }))
}

/** Earned when every released world is finished. Skipping ahead clears no level, so it does not count. */
export function certificateEarned(p: Progress): boolean {
  const worlds = releasedWorlds(p)
  return worlds.length > 0 && worlds.every((w) => w.done)
}

/**
 * The day the last level was cleared. Levels cleared before dates were kept
 * have no date: if none has one, the certificate is dated today.
 */
export function certificateDate(p: Progress, today: Date): Date {
  let latest: Date | null = null
  for (const level of LEVELS) {
    const iso = clearedDate(p, level.id)
    if (!iso) continue
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) continue
    if (!latest || date > latest) latest = date
  }
  return latest ?? today
}

/** A typed name, tidied: no line breaks or control characters, single spaces, at most 40 characters. */
export function cleanName(raw: string): string {
  return [...raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trimStart()].slice(0, MAX_NAME_LENGTH).join('')
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export type CertificateData = {
  /** The name on the certificate, trimmed. Empty until the player types one. */
  name: string
  worlds: { num: number; name: string }[]
  /** "9 DEC 2026" */
  date: string
  /** "9 December 2026" */
  dateSpoken: string
  /** "December 2026", as LinkedIn's form asks for it. */
  issueMonth: string
  fileName: string
  /** The certificate in plain words, for under the picture. */
  caption: string
  /** Text alternative for the picture: the caption and the "not an exam" line. */
  alt: string
  linkedInUrl: string
}

/**
 * The link for ADD TO LINKEDIN: LinkedIn's "add certification" form.
 *
 * LinkedIn's help pages (checked December 2026) say the form no longer fills
 * itself in from the link, and that links with these details in them keep
 * working. So the details are sent along in case LinkedIn uses them, and the
 * page also lists them for the player to type. The player's name is not in
 * the link.
 */
export function linkedInUrl(date: Date): string {
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: CERTIFICATE_TITLE,
    organizationId: LINKEDIN_ORGANIZATION_ID,
    issueYear: String(date.getFullYear()),
    issueMonth: String(date.getMonth() + 1),
    certUrl: SITE_URL,
  })
  return `https://www.linkedin.com/profile/add?${params.toString()}`
}

/** Everything the certificate shows, or null if it is not earned yet. */
export function certificateData(p: Progress, name: string, today: Date): CertificateData | null {
  if (!certificateEarned(p)) return null
  const date = certificateDate(p, today)
  const worlds = releasedWorlds(p).map((w) => ({ num: w.num, name: w.name }))
  const shown = cleanName(name).trim()
  const dateSpoken = `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
  const caption = `Certificate of completion. ${shown || 'Your name'} finished every world of Pixel Linux Quest: ${worlds.map((w) => `World ${w.num}, ${w.name}`).join('; ')}. Finished on ${dateSpoken}.`
  return {
    name: shown,
    worlds,
    date: formatCardDate(date),
    dateSpoken,
    issueMonth: `${MONTHS[date.getMonth()]} ${date.getFullYear()}`,
    fileName: 'pixel-linux-quest-certificate.png',
    caption,
    alt: `${caption} ${NOT_AN_EXAM}`,
    linkedInUrl: linkedInUrl(date),
  }
}

/** The text shared from the certificate. It does not include the player's name. */
export function certificateShareText(worldCount: number): string {
  return `I finished all ${worldCount} worlds of Pixel Linux Quest and earned my certificate of completion! Learn Linux in your browser: ${SITE_URL}`
}

// ---- The name, saved in this browser -----------------------------------------

const KEY = 'plq.certificate'
const VERSION = 1

export function loadCertificateName(): string {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return ''
    const parsed = JSON.parse(raw) as { version?: unknown; name?: unknown } | null
    if (!parsed || parsed.version !== VERSION || typeof parsed.name !== 'string') return ''
    return cleanName(parsed.name)
  } catch {
    return ''
  }
}

export function saveCertificateName(name: string): void {
  try {
    const clean = cleanName(name)
    if (clean.trim() === '') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify({ version: VERSION, name: clean }))
  } catch {
    // Storage blocked: the name lasts for this visit only.
  }
}
