import { expect, test } from '@playwright/test'

// Every page has a tab title of its own. Before this, all of them were
// "Pixel Linux Quest".

const ROUTES = [
  '/', '/about', '/intro', '/map', '/level/w1-l1-what-is-linux', '/level/w2-l4-dig-a-folder', '/level/no-such-level',
  '/sandbox', '/teachers', '/skip/2', '/skip/3', '/try/1', '/try/2', '/try/3', '/badges', '/certificate', '/card/1',
  '/break', '/cheatsheet/1', '/cheatsheet/2', '/cheatsheet/3', '/practice', '/privacy', '/terms', '/review', '/recap',
  '/roadmap', '/settings', '/whats-new', '/daily', '/explain', '/faq', '/builder', '/glossary', '/spellbook', '/syllabus', '/embed',
  '/no-such-page',
]

test.beforeEach(async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
})

test('every page has its own tab title, ending in the site name', async ({ page }) => {
  const seen = new Map<string, string>()
  for (const route of ROUTES) {
    await page.goto(route)
    await expect(page.locator('h1').first()).toBeVisible()
    const title = await page.title()
    if (route === '/') expect(title).toBe('Pixel Linux Quest')
    else expect(title, route).toMatch(/^.+ \| Pixel Linux Quest$/)
    expect(seen.get(title), `${route} has the same title as ${seen.get(title)}`).toBeUndefined()
    seen.set(title, route)
  }
})

test('the title follows the page, and comes back with Back', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Pixel Linux Quest')
  await page.getByRole('contentinfo').getByRole('link', { name: 'FAQ', exact: true }).click()
  await expect(page).toHaveTitle('FAQ | Pixel Linux Quest')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Syllabus', exact: true }).click()
  await expect(page).toHaveTitle('Syllabus | Pixel Linux Quest')
  await page.goBack()
  await expect(page).toHaveTitle('FAQ | Pixel Linux Quest')
  await page.goBack()
  await expect(page).toHaveTitle('Pixel Linux Quest')
})
