import { expect, test, type Page } from '@playwright/test'

import { getComic, panelText } from '../src/content/comics'
import { getLevel } from '../src/content/levels'

// The knowledge break, used like a learner: reached from the lesson, read
// with the keyboard, saved as seen, and left with its one yellow button.

const LEVEL = 'w1-l1-what-is-linux'
const comic = getComic('a-hobby-in-helsinki')!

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
  // Nothing scrolls sideways, and the words on the screen stay inside its picture.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  for (const panel of await page.getByTestId('comic-panels').getByRole('listitem').all()) {
    const box = await panel.boundingBox()
    const words = await panel.locator('p').first().boundingBox()
    expect(words!.x).toBeGreaterThanOrEqual(box!.x)
    expect(words!.x + words!.width).toBeLessThanOrEqual(box!.x + box!.width + 1)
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
  await expect(page.getByTestId('comic-text').getByRole('listitem')).toHaveText(comic.panels.map(panelText))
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

// The comic with speech bubbles is in the middle of a level made of tasks:
// play the tasks before it with the content's own answers.
const BUBBLE_LEVEL = getLevel('w1-l2-distro-families')!

async function toBubbleComic(page: Page) {
  await page.goto(`/level/${BUBBLE_LEVEL.id}`)
  const start = page.getByRole('button', { name: 'Start practice', exact: true })
  const next = page.getByRole('button', { name: 'Next', exact: true })
  for (const task of BUBBLE_LEVEL.tasks!.slice(0, BUBBLE_LEVEL.breakAfterTask ?? 0)) {
    for (let i = 0; i < 6 && !(await start.isVisible()); i++) await next.click()
    await start.click()
    for (const step of task.practice.objectives) {
      if (step.ask) {
        const card = page.getByTestId('ask-card')
        await expect(card).toContainText(step.ask.question)
        await card.getByRole('radio').nth(step.ask.correct).click()
        await card.getByRole('button', { name: 'Check answer' }).click()
      } else {
        await page.getByRole('textbox').fill(step.answer)
        await page.getByRole('textbox').press('Enter')
      }
    }
    await expect(page.getByRole('status', { name: 'Task done' })).toBeVisible()
    await next.click()
  }
  await expect(page.getByRole('heading', { name: 'Knowledge point' })).toBeVisible()
  for (const img of await page.getByRole('img').all()) {
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(528)
  }
}

/** For each panel with a speech bubble: where the bubble starts, and where its picture starts and ends. */
async function bubblePlaces(page: Page) {
  const places: { bubble: number; pictureTop: number; pictureEnd: number }[] = []
  for (const panel of await page.getByTestId('comic-panels').getByRole('listitem').all()) {
    const picture = (await panel.getByRole('img').boundingBox())!
    const pictureEnd = picture.y + picture.height

    // The panel number stays in the bottom-left corner of the picture.
    const number = (await panel.getByTestId('comic-number').boundingBox())!
    expect(Math.abs(number.x - picture.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(number.y + number.height - pictureEnd)).toBeLessThanOrEqual(1)

    const bubble = panel.getByTestId('comic-bubble')
    if ((await bubble.count()) === 0) continue
    const box = (await bubble.boundingBox())!
    // Inside the panel, side to side.
    const frame = (await panel.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(frame.x)
    expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width)
    places.push({ bubble: box.y, pictureTop: picture.y, pictureEnd })
  }
  expect(places.length).toBeGreaterThan(0)
  return places
}

test.describe('at Extra large text', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('plq.settings', JSON.stringify({ textSize: 'xlarge' })))
  })

  test('on a phone a speech bubble sits under its picture, and on a wide screen on it', async ({ page }) => {
    await toBubbleComic(page)
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'xlarge')
    const phone = (page.viewportSize()?.width ?? 0) <= 700
    for (const place of await bubblePlaces(page)) {
      if (phone) expect(place.bubble, 'the bubble starts under the picture').toBeGreaterThanOrEqual(place.pictureEnd)
      else expect(place.bubble, 'the bubble is on the picture').toBeLessThan(place.pictureEnd)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  })
})

test('at the normal text size a speech bubble is on its picture, also on a phone', async ({ page }) => {
  await toBubbleComic(page)
  for (const place of await bubblePlaces(page)) {
    expect(place.bubble).toBeGreaterThanOrEqual(place.pictureTop)
    expect(place.bubble).toBeLessThan(place.pictureEnd)
  }
})
