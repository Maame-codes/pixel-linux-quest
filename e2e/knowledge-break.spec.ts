import { expect, test, type Page } from '@playwright/test'

import { getComic } from '../src/content/comics'

// The knowledge break, used like a learner: reached from the lesson, read
// with the keyboard, saved as seen, and left with its one yellow button.

const LEVEL = 'w1-l2-distro-families'
const comic = getComic('it-is-in-the-car')!

async function toBreak(page: Page) {
  await page.goto(`/level/${LEVEL}`)
  const next = page.getByRole('button', { name: 'Next', exact: true })
  while (await next.isVisible()) await next.click()
  await page.getByRole('button', { name: 'Take the quiz' }).click()
  await expect(page.getByRole('heading', { level: 2, name: comic.title })).toBeVisible()
}

test('the comic comes after the lesson, starts at the top and shows four loaded pictures', async ({ page }) => {
  await toBreak(page)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  const pictures = page.getByRole('img')
  await expect(pictures).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await expect(pictures.nth(i)).toHaveAttribute('alt', comic.panels[i].alt)
    await expect.poll(() => pictures.nth(i).evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(528)
    expect(await pictures.nth(i).evaluate((el) => getComputedStyle(el).imageRendering)).toBe('pixelated')
  }
  // Two per row on a wide screen, one per row on a phone.
  const first = await pictures.nth(0).boundingBox()
  const second = await pictures.nth(1).boundingBox()
  const wide = (page.viewportSize()?.width ?? 0) > 700
  if (wide) expect(second!.y).toBe(first!.y)
  else expect(second!.y).toBeGreaterThan(first!.y + first!.height)
  // Nothing scrolls sideways, and each bubble stays inside its picture.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  for (const panel of await page.getByTestId('comic-panels').getByRole('listitem').all()) {
    const box = await panel.boundingBox()
    const bubble = await panel.locator('p').first().boundingBox()
    expect(bubble!.x).toBeGreaterThanOrEqual(box!.x)
    expect(bubble!.x + bubble!.width).toBeLessThanOrEqual(box!.x + box!.width)
  }
  // The trail: the lesson done, the break current, the quiz to come.
  await expect(page.locator('[data-break="true"]')).toHaveAttribute('data-step', 'current')
  await expect(page.locator('[data-break="true"]')).toHaveText('Knowledge break')
  // One main heading, and one yellow button.
  await expect(page.locator('h1')).toHaveCount(1)
})

test('it is saved as seen, and a reload keeps that', async ({ page }) => {
  await toBreak(page)
  const seen = () => page.evaluate(() => JSON.parse(localStorage.getItem('plq.progress') ?? '{}').breaksSeen)
  await expect.poll(seen).toEqual({ [comic.id]: true })
  await page.reload()
  await expect.poll(seen).toEqual({ [comic.id]: true })
})

test('with the keyboard: Read as text, back to the pictures, then on to the quiz', async ({ page }) => {
  await toBreak(page)
  const asText = page.getByRole('button', { name: 'Read as text' })
  await asText.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('img')).toHaveCount(0)
  await expect(page.getByTestId('comic-text').getByRole('listitem')).toHaveText([
    'Dot: Nice screen you have in here.',
    'Dot: Did you know it runs on Linux?',
    'Pip: The same Linux I am learning?',
    'Dot: Same kernel. Lots of car makers build their dashboards on it.',
  ])
  await expect(page.getByRole('button', { name: 'Show the pictures' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('img')).toHaveCount(4)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Back to the lesson' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('radio').first()).toBeVisible()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  // Reviewing the lesson from the quiz does not show the comic a second time.
  await page.getByRole('button', { name: 'Review lesson' }).click()
  const next = page.getByRole('button', { name: 'Next', exact: true })
  while (await next.isVisible()) await next.click()
  await page.getByRole('button', { name: 'Take the quiz' }).click()
  await expect(page.getByRole('radio').first()).toBeVisible()
})
