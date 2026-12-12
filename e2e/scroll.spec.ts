import { expect, test, type Page } from '@playwright/test'

// Pages open at the top. Before this, a new page opened at the old page's
// scroll position: from the bottom of "/", the FAQ opened about 1,900px down.

test.beforeEach(async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
})

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))

async function toBottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => scrollY(page)).toBeGreaterThan(300)
}

/** A footer link to another page, for each page the bug was seen on. */
const FOOTER_CASES = [
  { from: '/', link: 'FAQ', to: /\/faq$/ },
  { from: '/about', link: 'Syllabus', to: /\/syllabus$/ },
  { from: '/faq', link: 'About', to: /\/about$/ },
  { from: '/syllabus', link: 'FAQ', to: /\/faq$/ },
]

for (const { from, link, to } of FOOTER_CASES) {
  test(`from the bottom of ${from}, the footer link ${link} opens its page at the top`, async ({ page }) => {
    await page.goto(from)
    await toBottom(page)
    await page.getByRole('contentinfo').getByRole('link', { name: link, exact: true }).click()
    await expect(page).toHaveURL(to)
    // The main heading has the focus, so a screen reader announces the page...
    const heading = page.locator('main h1').first()
    await expect(heading).toBeFocused()
    expect(await scrollY(page)).toBe(0)
    // ...with no focus ring after a click or a tap.
    expect(await heading.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none')
  })
}

test('a keyboard visitor sees where the focus went after a page change', async ({ page }) => {
  await page.goto('/faq')
  const link = page.getByRole('contentinfo').getByRole('link', { name: 'About', exact: true })
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.locator('main h1').first()).toBeFocused()
  expect(await scrollY(page)).toBe(0)
})

test('a #section link goes to that section, not to the top', async ({ page }) => {
  await page.goto('/about')
  await toBottom(page)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Worlds' }).click()
  await expect(page).toHaveURL(/\/#worlds$/)
  await expect(page.locator('#worlds')).toBeFocused()
  const top = await page.locator('#worlds').evaluate((el) => Math.round(el.getBoundingClientRect().top))
  expect(Math.abs(top)).toBeLessThanOrEqual(2)
  expect(await scrollY(page)).toBeGreaterThan(300)
  await expect(page.locator('#worlds')).toBeFocused()
})

test('a #section link on the page itself goes to the section too', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'How it works' }).click()
  await expect(page.locator('#how-it-works')).toBeFocused()
  const top = await page.locator('#how-it-works').evaluate((el) => Math.round(el.getBoundingClientRect().top))
  expect(Math.abs(top)).toBeLessThanOrEqual(2)
})

test('Back puts the visitor where they were, and Forward opens the next page as it was left', async ({ page }) => {
  // With reduce motion the first page's small terminal is finished at once, so the
  // page is as tall on the way back as it was when the visitor left it.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await toBottom(page)
  const link = page.getByRole('contentinfo').getByRole('link', { name: 'FAQ', exact: true })
  // Where the visitor is at the moment of the click.
  await link.scrollIntoViewIfNeeded()
  const left = await scrollY(page)
  await link.click()
  await expect(page.getByRole('heading', { level: 1, name: 'FAQ' })).toBeFocused()
  expect(await scrollY(page)).toBe(0)

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn Linux the fun way.' })).toBeVisible()
  await expect.poll(() => scrollY(page)).toBeGreaterThan(left - 40)
  expect(await scrollY(page)).toBeLessThan(left + 40)

  await page.goForward()
  await expect(page).toHaveURL(/\/faq$/)
  await expect.poll(() => scrollY(page)).toBe(0)
})

test('with reduce motion on, the page still jumps to the top', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await toBottom(page)
  await page.getByRole('contentinfo').getByRole('link', { name: 'FAQ', exact: true }).click()
  await expect(page.locator('main h1').first()).toBeFocused()
  // No animation to wait for: once the page is there, it is at the top.
  expect(await scrollY(page)).toBe(0)
})

/** Every route of the site, opened from the bottom of the first page. */
const ROUTES = [
  '/intro', '/map', '/level/w2-l4-dig-a-folder', '/level/w1-l1-what-is-linux', '/sandbox', '/teachers', '/skip/2',
  '/try/1', '/badges', '/about', '/certificate', '/card/1', '/break', '/cheatsheet/1', '/practice', '/privacy',
  '/terms', '/review', '/recap', '/roadmap', '/whats-new', '/daily', '/explain', '/faq', '/builder', '/glossary',
  '/spellbook', '/syllabus', '/no-such-page',
]

test('every route opens at the top when reached from a scrolled page', async ({ page }) => {
  await page.goto('/')
  for (const route of ROUTES) {
    await toBottom(page)
    // A change of address inside the app, to a place in the history that has not been seen.
    await page.evaluate((to) => {
      window.history.pushState({ key: `to-${to}` }, '', to)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, route)
    await expect(page).toHaveURL(new RegExp(`${route.replace(/[/?]/g, '\\$&')}$`))
    await expect.poll(() => scrollY(page), { message: route }).toBe(0)
    // Back to a tall page for the next one.
    await page.evaluate((from) => {
      window.history.pushState({ key: `home-after-${from}` }, '', '/')
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, route)
    await expect(page.getByRole('heading', { level: 1, name: 'Learn Linux the fun way.' })).toBeVisible()
  }
})

test('inside a level, the next lesson page and the test start in view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 })
  await page.goto('/level/w3-l1-copy-and-move')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  await next.scrollIntoViewIfNeeded()
  await toBottom(page)
  await next.click()
  // The new lesson page starts at the top of the window, not part way down.
  const trail = page.getByText(/^The lesson, 2 of \d+$/)
  await expect(trail).toBeInViewport()
  // On to the test: a new step, from the top.
  while (await next.isVisible()) await next.click()
  // The last lesson page is short: scroll as far as it goes.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => scrollY(page)).toBeGreaterThan(0)
  await page.getByRole('button', { name: /^(Start quest|Take the quiz|Spot the mistake|Start practice)$/ }).click()
  await expect.poll(() => scrollY(page)).toBe(0)
})
