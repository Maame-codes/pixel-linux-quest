import { getSettings } from '../arcade/settings'

/** True when the system asks for reduced motion. False where that cannot be read. */
export function systemPrefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/**
 * True when movement should stop: the system asks for reduced motion, or the
 * player turned on "Reduce motion" in the settings panel. Every script that
 * animates asks this, never matchMedia itself. The CSS side is the
 * `data-motion` attribute on <html> (src/game/displaySettings.ts).
 */
export function prefersReducedMotion(): boolean {
  return getSettings().reduceMotion || systemPrefersReducedMotion()
}
