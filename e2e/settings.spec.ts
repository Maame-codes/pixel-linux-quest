import { expect, test, type Page } from '@playwright/test'

// The settings page: reached by the gear, changes apply at once, and from a
// level the learner comes back to the same level and step.

test.beforeEach(async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
})

/** The gear in the header. On a phone the site header folds it behind Menu. */
async function openSettings(page: Page) {
  const gear = page.getByRole('link', { name: 'Settings' })
  if (!(await gear.isVisible())) await page.getByRole('button', { name: 'Menu' }).click()
  await gear.click()
  await expect(page).toHaveURL(/\/settings$/)
}

test('the gear opens the settings page, a change applies at once, and Back returns', async ({ page }) => {
  await page.goto('/faq')
  await openSettings(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()

  await page.getByRole('button', { name: 'Extra large' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'xlarge')
  await expect(page.getByTestId('settings-saved')).toHaveText('Saved')
  await expect(page.getByRole('region', { name: 'Reading and motion' }).getByText('Saved')).toBeVisible()
  // Saved as before: the same key and the same field.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('plq.settings') ?? '{}').textSize)).toBe('xlarge')

  await page.getByRole('link', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(/\/faq$/)
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'xlarge')
})

test('every control is at least 44px tall', async ({ page }) => {
  await page.goto('/settings')
  const sizes = await page
    .locator('main button, main a[class*="utton"]')
    .evaluateAll((els) =>
      els.map((el) => ({ name: el.textContent?.trim() ?? '', height: Math.round(el.getBoundingClientRect().height) })),
    )
  expect(sizes.length).toBeGreaterThan(15)
  for (const { name, height } of sizes) expect(height, name).toBeGreaterThanOrEqual(44)
})

test('from a level, the settings and back again: the same level and the same step', async ({ page }) => {
  await page.goto('/level/w3-l1-copy-and-move')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  while (await next.isVisible()) await next.click()
  await page.getByRole('button', { name: 'Start quest' }).click()
  const input = page.getByRole('textbox')
  await input.fill('mkdir treasure')
  await input.press('Enter')
  const log = page.getByRole('log', { name: 'Terminal output' })
  await expect(log).toContainText('mkdir treasure')

  await openSettings(page)
  await page.getByRole('switch', { name: /^Sound/ }).click()
  await page.getByRole('link', { name: 'Back to the level' }).click()

  await expect(page).toHaveURL(/\/level\/w3-l1-copy-and-move$/)
  // The terminal with what was typed, not the lesson.
  await expect(page.getByRole('log', { name: 'Terminal output' })).toContainText('mkdir treasure')

  // The browser's own Back does the same.
  await openSettings(page)
  await page.goBack()
  await expect(page.getByRole('log', { name: 'Terminal output' })).toContainText('mkdir treasure')
})

test('the page asks search engines not to list it', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex')
  const sitemap = await (await page.request.get('/sitemap.xml')).text()
  expect(sitemap).not.toContain('/settings')
})
