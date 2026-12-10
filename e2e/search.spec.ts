import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { LEVELS } from '../src/content/levels'

// Site search: the box in the top menu (behind the Menu button on a phone).
// Type, see results, open one with the keyboard, land on the right page.

/** A save with every level cleared, so every command is unlocked. */
const FULL_SAVE = JSON.stringify({
  version: 1,
  completed: Object.fromEntries(LEVELS.map((level) => [level.id, true])),
  introSeen: true,
  secrets: {},
  bonusXp: 0,
})

async function openSearch(page: Page, path: string, save?: string) {
  await page.route('**/_vercel/**', (route) => route.abort())
  if (save) await page.addInitScript((value) => localStorage.setItem('plq.progress', value), save)
  await page.goto(path)
  const fold = page.getByRole('button', { name: 'Menu', exact: true })
  if (await fold.isVisible()) await fold.click()
  const box = page.getByRole('combobox', { name: 'Search' })
  await expect(box).toBeVisible()
  return box
}

const results = (page: Page) => page.getByRole('listbox', { name: 'Search results' }).getByRole('option')

test('a glossary word: type, move with the arrow keys, Enter opens it', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const box = await openSearch(page, '/map')

  await box.focus()
  await page.keyboard.type('kern')
  await expect(results(page).first()).toContainText('kernel')
  await expect(page.getByRole('search').getByTestId('search-count')).toHaveText(/^\d+ results?$/)
  await expect(box).toHaveAttribute('aria-expanded', 'true')

  // The open list has no accessibility violations and does not widen the page.
  const scan = await new AxeBuilder({ page }).analyze()
  expect(scan.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  const width = await page.evaluate(() => ({
    page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    screen: document.documentElement.clientWidth,
  }))
  expect(width.page).toBeLessThanOrEqual(width.screen)

  // Down and back up again: the focus stays in the box, the first result is the active one.
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await expect(box).toBeFocused()
  await expect(results(page).first()).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/\/glossary#word-kernel$/)
  await expect(page.getByRole('heading', { name: "Pip's glossary" })).toBeVisible()
  await expect(page.locator('#word-kernel')).toBeInViewport()
  expect(errors).toEqual([])
})

test('a command: Enter opens its row in the spellbook', async ({ page }) => {
  const box = await openSearch(page, '/map', FULL_SAVE)
  await box.focus()
  await page.keyboard.type('mkdir')
  await expect(results(page).first()).toContainText('Command')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/spellbook#spell-mkdir$/)
  await expect(page.locator('#spell-mkdir')).toBeInViewport()
})

test('a locked level is shown as locked and opens the map, an open one opens the level', async ({ page }) => {
  const last = LEVELS[LEVELS.length - 1]
  let box = await openSearch(page, '/glossary')
  await box.focus()
  await page.keyboard.type(last.title)
  await expect(results(page).first()).toContainText(last.title)
  await expect(results(page).first()).toContainText('Locked')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/map$/)

  const first = LEVELS[0]
  box = await openSearch(page, '/glossary')
  await box.focus()
  await page.keyboard.type(first.title)
  await expect(results(page).first()).toContainText(first.title)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/level/${first.id}$`))
})

test('Escape empties the box and closes the list, and nothing typed is saved or put in the address', async ({ page }) => {
  const box = await openSearch(page, '/map')
  await box.focus()
  await page.keyboard.type('zzzzqq')
  await expect(page.getByRole('search').getByTestId('search-count')).toHaveText('No results')
  await box.fill('kernel')
  await expect(results(page).first()).toBeVisible()

  const saved = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))
  expect(saved).not.toContain('kernel')
  expect(page.url()).not.toContain('kernel')

  await page.keyboard.press('Escape')
  await expect(box).toHaveValue('')
  await expect(page.getByRole('listbox', { name: 'Search results' })).toBeHidden()
  await expect(box).toBeVisible()
})
