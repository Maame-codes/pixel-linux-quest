import { expect, test, type Page } from '@playwright/test'

import { getLevel, LEVELS } from '../src/content/levels'

// The main journeys, played in a real browser the way a learner plays them.
// pages.spec.ts checks how every page looks (width, axe, errors); these
// tests check that the buttons and the terminal take the learner through.

// A level that is a lesson, then one terminal quest (the levels made of tasks
// are played by task-levels.spec.ts).
const CHALLENGE_ID = 'w3-l1-copy-and-move'
// The first level, where a new learner starts.
const FIRST_ID = LEVELS[0].id
// A level that ends in a quiz, while there is one: the levels rebuilt to the
// Lesson standard end in a terminal, and task-levels.spec.ts plays those.
const QUIZ_LEVEL = LEVELS.find((level) => level.test.kind === 'quiz')

const FINISH_LESSON = /^(Start quest|Take the quiz|Spot the mistake|Start practice)$/

// JavaScript errors anywhere in a flow fail it.
let errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Page view counting lives on Vercel, not on this test server.
  await page.route('**/_vercel/**', (route) => route.abort())
})

test.afterEach(() => {
  expect(errors, 'JavaScript errors during the flow').toEqual([])
})

/** Click Next through the lesson pages, then start the quest or quiz. */
async function finishLesson(page: Page): Promise<void> {
  const finish = page.getByRole('button', { name: FINISH_LESSON })
  const next = page.getByRole('button', { name: 'Next', exact: true })
  for (let i = 0; i < 12 && !(await finish.isVisible()); i++) await next.click()
  await finish.click()
  await expect(finish).toBeHidden()
  // A level with a knowledge break shows the comic first: go on past it.
  const afterBreak = page.getByRole('button', { name: 'Back to the lesson' })
  if (await afterBreak.isVisible()) await afterBreak.click()
  await expect(afterBreak).toBeHidden()
}

/** Type a command in the terminal and press Enter. */
async function run(page: Page, command: string): Promise<void> {
  const input = page.getByRole('textbox')
  await input.fill(command)
  await input.press('Enter')
  await expect(input).toHaveValue('')
}

/** What is saved as progress in this browser. */
async function savedProgress(page: Page): Promise<{ completed?: Record<string, unknown>; secrets?: Record<string, unknown> }> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('plq.progress') ?? '{}'))
}

test('title to map: press start, skip the story, reach the map', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Press start', exact: true }).click()
  await expect(page).toHaveURL(/\/intro$/)
  await expect(page.getByRole('heading', { name: 'The story of Linux' })).toBeVisible()

  await page.getByRole('button', { name: 'Skip the story' }).click()
  await expect(page).toHaveURL(/\/map$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Your journey' })).toBeVisible()

  // The story is only for a first visit: Press start now goes straight to the map.
  await page.goto('/')
  await page.getByRole('link', { name: 'Press start', exact: true }).click()
  await expect(page).toHaveURL(/\/map$/)
})

test('challenge level: lesson, commands in the terminal, level clear', async ({ page }) => {
  const level = getLevel(CHALLENGE_ID)
  if (!level || level.test.kind !== 'challenge') throw new Error(`${CHALLENGE_ID} is not a challenge level`)

  // A level opens by its address, also while its world is still locked.
  await page.goto(`/level/${CHALLENGE_ID}`)
  await finishLesson(page)

  const clear = page.getByRole('status').filter({ hasText: 'Level clear!' })
  await expect(clear).toBeHidden()
  for (const objective of level.test.objectives) await run(page, objective.answer)

  await expect(clear).toContainText(`+${level.xp} XP`)
  await expect(page.getByText('You learned')).toBeVisible()
  expect((await savedProgress(page)).completed?.[CHALLENGE_ID]).toBeTruthy()
})

test('quiz level: lesson, every question, level clear', async ({ page }) => {
  test.skip(!QUIZ_LEVEL, 'no level ends in a quiz today')
  const level = QUIZ_LEVEL!
  if (level.test.kind !== 'quiz') throw new Error(`${level.id} is not a quiz level`)

  await page.goto(`/level/${level.id}`)
  await finishLesson(page)

  for (const question of level.test.questions) {
    await expect(page.getByText(question.prompt, { exact: true })).toBeVisible()
    await page.getByRole('radio').nth(question.correct).click()
    await expect(page.getByText('Correct!')).toBeVisible()
    await page.getByRole('button', { name: /^(Next|See results)$/ }).click()
  }

  await expect(page.getByRole('status').filter({ hasText: 'Level clear!' })).toContainText(`+${level.xp} XP`)
  await expect(page.getByRole('link', { name: 'Next level' })).toBeVisible()
  expect((await savedProgress(page)).completed?.[level.id]).toBeTruthy()
})

test('sandbox: destroy the system, then Reset brings the terminal back', async ({ page }) => {
  await page.goto('/sandbox')
  await run(page, 'touch flag.txt')
  await run(page, 'ls')
  const log = page.getByRole('log', { name: 'Terminal output' })
  await expect(log).toContainText('flag.txt')

  // Without sudo and --no-preserve-root, rm refuses, as GNU rm does.
  await run(page, 'rm -rf /')
  await expect(log).toContainText("rm: it is dangerous to operate recursively on '/'")

  const input = page.getByRole('textbox')
  await input.fill('sudo rm -rf --no-preserve-root /')
  await input.press('Enter')
  // The collapse plays first, then the crash screen replaces the terminal.
  await expect(page.getByRole('heading', { level: 1, name: 'System destroyed' })).toBeVisible()
  await expect(page.getByText('Secret badge: Chaos Penguin')).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  expect((await savedProgress(page)).secrets?.['chaos-penguin']).toBeTruthy()

  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Break It sandbox' })).toBeVisible()
  await expect(page.getByRole('textbox')).toBeEnabled()

  // A fresh system: the file made before the crash is gone, the home folder is back.
  await run(page, 'pwd')
  await expect(log).toContainText('/home/pip')
  await run(page, 'ls')
  await expect(log).not.toContainText('flag.txt')
})

test('break room: open a game, start, pause, resume, back to the quest', async ({ page }) => {
  // Start from a level, so there is a quest to go back to.
  await page.goto(`/level/${FIRST_ID}`)
  await page.getByRole('link', { name: 'Break room' }).click()
  await expect(page).toHaveURL(/\/break$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Break room' })).toBeVisible()
  // A break taken from a level starts with a timer.
  await expect(page.getByRole('timer')).toBeVisible()

  await page.getByRole('button', { name: 'Play Packet Snake' }).click()
  const game = page.getByRole('region', { name: 'Packet Snake' })
  await expect(game.locator('canvas')).toBeVisible()

  await game.getByRole('button', { name: 'Start' }).click()
  await expect(game.getByRole('button', { name: 'Start' })).toBeHidden()

  // Pause straight away, before the round can end by itself.
  await game.getByRole('button', { name: 'Pause' }).click()
  await expect(game.getByText('Paused')).toBeVisible()
  await game.getByRole('button', { name: 'Resume' }).first().click()
  await expect(game.getByText('Paused')).toBeHidden()

  // P pauses too.
  await page.keyboard.press('p')
  await expect(game.getByText('Paused')).toBeVisible()

  await page.getByRole('button', { name: 'Back to my quest' }).click()
  await expect(page).toHaveURL(new RegExp(`/level/${FIRST_ID}$`))
  await expect(page.getByRole('button', { name: /^(Next|Take the quiz)$/ })).toBeVisible()
})
