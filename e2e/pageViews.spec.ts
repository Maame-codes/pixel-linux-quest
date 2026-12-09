import { expect, test, type Page } from '@playwright/test'

type Queued = [string, { route?: string; path?: string }?]

// With the counting script blocked, page views wait in a queue on the page,
// which shows exactly what would be counted.
async function queuedPageViews(page: Page) {
  const queue = await page.evaluate(() => (window as unknown as { vaq?: Queued[] }).vaq ?? [])
  return queue.filter(([kind]) => kind === 'pageview').map(([, view]) => view)
}

test.beforeEach(async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
})

test('the first page is counted, and every level under one route', async ({ page }) => {
  await page.goto('/level/w2-l4-dig-a-folder')
  expect(await queuedPageViews(page)).toEqual([{ route: '/level/[id]', path: '/level/w2-l4-dig-a-folder' }])
})

test('page changes inside the app are counted without reloading, and no cookie is set', async ({ page }) => {
  await page.goto('/map')
  // The Glossary link is in the Tools menu, which on a phone sits behind the Menu button.
  const fold = page.getByRole('button', { name: 'Menu', exact: true })
  if (await fold.isVisible()) await fold.click()
  await page.getByRole('button', { name: /^Tools/ }).click()
  await page.getByRole('link', { name: 'Glossary' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText("Pip's glossary")
  expect(await queuedPageViews(page)).toEqual([
    { route: '/map', path: '/map' },
    { route: '/glossary', path: '/glossary' },
  ])
  expect(await page.context().cookies()).toEqual([])
})

test('an address that is not a page is not passed on', async ({ page }) => {
  await page.goto('/someone@example.com')
  expect(await queuedPageViews(page)).toEqual([{ route: '/[not-found]', path: '/[not-found]' }])
})
