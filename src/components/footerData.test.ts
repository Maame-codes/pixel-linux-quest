import { describe, expect, it } from 'vitest'

import { FOOTER_GROUP_TITLES, FOOTER_GROUPS, FOOTER_LINKS, groupFooterLinks, type FooterLink } from './footerData'

describe('the footer links', () => {
  it('sorts links into the groups, in order, and leaves out an empty group', () => {
    const links: FooterLink[] = [
      { group: 'about', order: 20, label: 'Second', to: '/second' },
      { group: 'learn', order: 10, label: 'Only', to: '/only' },
      { group: 'about', order: 10, label: 'First', to: '/first' },
    ]
    const groups = groupFooterLinks(links)
    expect(groups.map((group) => group.id)).toEqual(['learn', 'about'])
    expect(groups[1].links.map((link) => link.label)).toEqual(['First', 'Second'])
  })

  it('finds the link files, Build a level among them', () => {
    expect(FOOTER_LINKS.some((link) => link.to === '/builder' && link.label === 'Build a level')).toBe(true)
    expect(FOOTER_GROUPS.flatMap((group) => group.links)).toHaveLength(FOOTER_LINKS.length)
  })

  it('every link has a known group, a site path of its own and a plain label', () => {
    const groupIds = FOOTER_GROUP_TITLES.map((group) => group.id)
    for (const link of FOOTER_LINKS) {
      expect(groupIds, link.label).toContain(link.group)
      expect(link.to, link.label).toMatch(/^\/[a-z0-9/-]*$/)
      expect(link.label, link.label).not.toMatch(/[–—]/)
      expect(link.label.trim().length, link.to).toBeGreaterThan(0)
    }
    const paths = FOOTER_LINKS.map((link) => link.to)
    expect(new Set(paths).size).toBe(paths.length)
  })
})
