// The footer's page links, in small groups.
//
// Each link is its own file in ./footerLinks/ (one default export), and this
// module collects them, so a new page adds a file there and edits nothing
// that another page also edits.

export type FooterGroupId = 'learn' | 'takePart' | 'about'

export type FooterLink = {
  group: FooterGroupId
  /** Place inside its group, lowest first. Leave gaps (10, 20, 30). */
  order: number
  /** Sentence case, like "Build a level". */
  label: string
  /** A page of this site, starting with a slash, or a full https address outside it. */
  to: string
}

/** True for a link that leaves the site: it opens in a new tab and says so. */
export function isOutsideLink(link: FooterLink): boolean {
  return link.to.startsWith('https://')
}

export type FooterGroup = { id: FooterGroupId; title: string; links: FooterLink[] }

/** The groups in the order they are shown. */
export const FOOTER_GROUP_TITLES: { id: FooterGroupId; title: string }[] = [
  { id: 'learn', title: 'Learn' },
  { id: 'takePart', title: 'Take part' },
  { id: 'about', title: 'About' },
]

/** Sorts links into their groups. A group with no links is left out. */
export function groupFooterLinks(links: FooterLink[]): FooterGroup[] {
  return FOOTER_GROUP_TITLES.map(({ id, title }) => ({
    id,
    title,
    links: links
      .filter((link) => link.group === id)
      .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label)),
  })).filter((group) => group.links.length > 0)
}

const files = import.meta.glob<{ default: FooterLink }>('./footerLinks/*.ts', { eager: true })

/** Every footer link there is a file for. */
export const FOOTER_LINKS: FooterLink[] = Object.values(files).map((file) => file.default)

export const FOOTER_GROUPS: FooterGroup[] = groupFooterLinks(FOOTER_LINKS)
