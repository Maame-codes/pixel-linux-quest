import { describe, expect, it } from 'vitest'

import { TEXT_SIZES } from '../arcade/settings'
import css from './global.css?raw'
import { scaledFontSize, textScale } from './textScale'

describe('scaledFontSize', () => {
  it('multiplies reading text by --text-scale', () => {
    expect(scaledFontSize('18px')).toBe('calc(18px * var(--text-scale, 1))')
    expect(scaledFontSize('22px')).toBe('calc(22px * var(--text-scale, 1))')
    expect(scaledFontSize(' 15.5px ')).toBe('calc(15.5px * var(--text-scale, 1))')
  })

  it('multiplies headings, from 24px up, by --head-scale', () => {
    expect(scaledFontSize('24px')).toBe('calc(24px * var(--head-scale, 1))')
    expect(scaledFontSize('64px')).toBe('calc(64px * var(--head-scale, 1))')
  })

  it('leaves everything that is not plain px alone', () => {
    for (const value of ['0.9em', 'inherit', '100%', 'calc(18px * 2)', 'var(--size)', '1rem']) {
      expect(scaledFontSize(value)).toBe(value)
    }
  })
})

describe('the textScale plugin', () => {
  it('changes font-size declarations only', () => {
    const plugin = textScale()
    const size = { prop: 'font-size', value: '20px' }
    const width = { prop: 'width', value: '20px' }
    const relative = { prop: 'font-size', value: '0.9em' }
    for (const decl of [size, width, relative]) plugin.Declaration(decl)
    expect(size.value).toBe('calc(20px * var(--text-scale, 1))')
    expect(width.value).toBe('20px')
    expect(relative.value).toBe('0.9em')
  })
})

describe('the scales in global.css', () => {
  it('has a rule for every text size above Normal, and never makes text smaller', () => {
    for (const size of TEXT_SIZES.filter((s) => s !== 'normal')) {
      const rule = new RegExp(`:root\\[data-text-size='${size}'\\]\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
      const text = Number(/--text-scale:\s*([\d.]+)/.exec(rule)?.[1])
      const head = Number(/--head-scale:\s*([\d.]+)/.exec(rule)?.[1])
      expect(text).toBeGreaterThan(1)
      expect(head).toBeGreaterThan(1)
      expect(head).toBeLessThanOrEqual(text)
    }
  })

  it('stops movement for the reduce motion setting as it does for the system setting', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/:root\[data-motion='reduce'\] \*::after \{\s*animation: none !important;/)
  })
})
