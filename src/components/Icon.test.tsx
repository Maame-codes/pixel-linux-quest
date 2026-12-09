import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import reference from '../../design-reference/redesign/icons.md?raw'
import tokens from '../styles/tokens.css?raw'
import { Icon } from './Icon'
import { ICON_COLOURS, ICON_SIZE, ICONS, iconRects, type IconName } from './iconData'

const NAMES = Object.keys(ICONS) as IconName[]

/** The grids as the design reference gives them, by icon name. */
function referenceGrids(): Record<string, string[]> {
  const text = reference.replaceAll('\r\n', '\n')
  const grids: Record<string, string[]> = {}
  for (const section of text.split(/^## /m).slice(1)) {
    const name = section.match(/^(\w+):/)?.[1]
    const grid = section.match(/```\n([\s\S]*?)```/)?.[1]
    if (name && grid) grids[name] = grid.trim().split('\n')
  }
  return grids
}

describe('the pixel icons', () => {
  it('are the icons of the design reference, pixel for pixel', () => {
    const reference = referenceGrids()
    expect(Object.keys(reference).sort()).toEqual([...NAMES].sort())
    for (const name of NAMES) expect([...ICONS[name]], name).toEqual(reference[name])
  })

  it('are 12 by 12 and use only letters from the colour key', () => {
    for (const name of NAMES) {
      expect(ICONS[name], name).toHaveLength(ICON_SIZE)
      for (const row of ICONS[name]) {
        expect(row, name).toHaveLength(ICON_SIZE)
        for (const ch of row) expect(ch === '.' || ch === 'X' || ch in ICON_COLOURS, `${name}: ${ch}`).toBe(true)
      }
    }
  })

  it('use the colours of the key, which are all in tokens.css', () => {
    for (const colour of Object.values(ICON_COLOURS)) expect(tokens, colour).toContain(colour)
    expect(tokens).toContain('--purple: #5d275d')
    expect(tokens).toContain('--red: #b13e53')
  })

  it('paint one rectangle for each run of pixels, and every pixel once', () => {
    for (const name of NAMES) {
      const painted = iconRects(name).reduce((sum, r) => sum + r.w, 0)
      const pixels = ICONS[name].join('').replaceAll('.', '').length
      expect(painted, name).toBe(pixels)
    }
  })

  it('paint the cabinet in the colour passed in', () => {
    const fills = new Set(iconRects('cab', '#41a6f6').map((r) => r.fill))
    expect(fills).toContain('#41a6f6')
    expect(new Set(iconRects('cab', '#ef7d57').map((r) => r.fill))).not.toContain('#41a6f6')
  })

  it('can be painted in one colour, for locked things', () => {
    const fills = new Set(iconRects('island', undefined, '#566c86').map((r) => r.fill))
    expect([...fills]).toEqual(['#566c86'])
    // Dark parts stay dark, and never keep their own colour.
    expect(new Set(iconRects('cave', undefined, '#566c86').map((r) => r.fill))).toEqual(new Set(['#566c86', '#333c57']))
  })

  it('is hidden from screen readers when it only decorates', () => {
    const { container } = render(<Icon name="star" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).not.toHaveAttribute('role')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('has a label when it carries meaning', () => {
    render(<Icon name="lock" label="Locked" />)
    const svg = screen.getByRole('img', { name: 'Locked' })
    expect(svg).not.toHaveAttribute('aria-hidden')
    expect(svg).toHaveAttribute('viewBox', '0 0 12 12')
  })

  it('draws every icon', () => {
    for (const name of NAMES) {
      const { container, unmount } = render(<Icon name={name} size={48} />)
      const svg = container.querySelector('svg')
      expect(svg, name).toHaveAttribute('width', '48')
      expect(container.querySelectorAll('rect').length, name).toBeGreaterThan(0)
      unmount()
    }
  })
})
