import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { LEVELS } from '../src/content/levels'

// "Read more" sits on the last lesson page, which pages.spec.ts does not open.
// Every level with sources is taken there and checked the same way: the links
// are there, nothing is wider than the screen, and axe finds nothing.
for (const level of LEVELS.filter((l) => (l.sources ?? []).length > 0)) {
  test(`${level.id}, read more`, async ({ page }) => {
    const sources = level.sources ?? []
    await page.route('**/_vercel/**', (route) => route.abort())
    await page.goto(`/level/${level.id}`)
    for (let i = 1; i < level.lessonPages.length; i++) {
      await expect(page.getByRole('heading', { name: 'Read more' })).toHaveCount(0)
      await page.getByRole('button', { name: 'Next', exact: true }).click()
    }
    await expect(page.getByRole('heading', { name: 'Read more' })).toBeVisible()
    for (const source of sources) {
      const link = page.getByRole('link', { name: `${source.title} (opens in a new tab)`, exact: true })
      await expect(link).toHaveAttribute('href', source.url)
      await expect(link).toHaveAttribute('target', '_blank')
      const box = await link.boundingBox()
      expect(box?.height ?? 0, `${source.title} is tall enough to tap`).toBeGreaterThanOrEqual(44)
    }
    await page.evaluate(() => document.fonts.ready)

    const width = await page.evaluate(() => ({
      page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      screen: document.documentElement.clientWidth,
    }))
    expect(width.page, 'page is wider than the screen').toBeLessThanOrEqual(width.screen)

    const scan = await new AxeBuilder({ page }).analyze()
    expect(
      scan.violations.map((v) => ({ rule: v.id, where: v.nodes.map((node) => node.target.join(' ')) })),
      'axe accessibility violations',
    ).toEqual([])
  })
}

test('a level without sources has no Read more', async ({ page }) => {
  const level = LEVELS.find((l) => l.sources === undefined)
  test.skip(level === undefined, 'every level has sources')
  if (!level) return
  await page.route('**/_vercel/**', (route) => route.abort())
  await page.goto(`/level/${level.id}`)
  for (let i = 1; i < level.lessonPages.length; i++) {
    await page.getByRole('button', { name: 'Next', exact: true }).click()
  }
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeEnabled()
  await expect(page.getByRole('heading', { name: 'Read more' })).toHaveCount(0)
})
