import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { reloadSettings, setSetting } from '../arcade/settings'
import { prefersReducedMotion, systemPrefersReducedMotion } from './motion'

const realMatchMedia = window.matchMedia

function systemSays(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia
}

describe('prefersReducedMotion', () => {
  beforeEach(() => {
    localStorage.clear()
    reloadSettings()
  })
  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  it('is false when neither the system nor the site setting asks for it', () => {
    systemSays(false)
    expect(prefersReducedMotion()).toBe(false)
  })

  it('is true when the system asks for it', () => {
    systemSays(true)
    expect(systemPrefersReducedMotion()).toBe(true)
    expect(prefersReducedMotion()).toBe(true)
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
  })

  it('is true when the site setting is on, whatever the system says', () => {
    systemSays(false)
    setSetting('reduceMotion', true)
    expect(systemPrefersReducedMotion()).toBe(false)
    expect(prefersReducedMotion()).toBe(true)
    setSetting('reduceMotion', false)
    expect(prefersReducedMotion()).toBe(false)
  })

  it('is false where the system setting cannot be read', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia
    expect(prefersReducedMotion()).toBe(false)
    setSetting('reduceMotion', true)
    expect(prefersReducedMotion()).toBe(true)
  })
})
