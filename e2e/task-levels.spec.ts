import { expect, test, type Page } from '@playwright/test'

import { LEVELS } from '../src/content/levels'
import type { Objective } from '../src/content/types'

// Every level made of tasks, played from its first page to the level clear
// screen with the content's own answers, at phone and desktop width. After
// every page, every typed command and every answered question the page must
// not be wider than the screen: a long path in an answer option, or a long
// line in Pip's reply, is only on screen at one step of one task.

const TASK_LEVELS = LEVELS.filter((level) => level.tasks)

let errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Page view counting lives on Vercel, not on this test server.
  await page.route('**/_vercel/**', (route) => route.abort())
})

test.afterEach(() => {
  expect(errors, 'JavaScript errors during the level').toEqual([])
})

/** Nothing makes the page wider than the screen. */
async function expectNoSidewaysScroll(page: Page, where: string): Promise<void> {
  const width = await page.evaluate(() => ({
    page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    screen: document.documentElement.clientWidth,
  }))
  expect(width.page, `the page scrolls sideways at: ${where}`).toBeLessThanOrEqual(width.screen)
}

/** Read a task's pages, one Next at a time, and start its practice. */
async function readPages(page: Page, where: string): Promise<void> {
  const start = page.getByRole('button', { name: 'Start practice', exact: true })
  const next = page.getByRole('button', { name: 'Next', exact: true })
  for (let i = 1; i <= 6; i++) {
    await expectNoSidewaysScroll(page, `${where}, page ${i}`)
    if (await start.isVisible()) break
    await next.click()
  }
  await start.click()
  await expect(start).toBeHidden()
}

/** Do every step of a terminal: type the command, or pick the right option. */
async function doSteps(page: Page, steps: Objective[], where: string): Promise<void> {
  await expectNoSidewaysScroll(page, `${where}, before the first step`)
  for (const [i, step] of steps.entries()) {
    const at = `${where}, step ${i + 1} (${step.id})`
    if (step.ask) {
      const card = page.getByTestId('ask-card')
      await expect(card).toContainText(step.ask.question)
      await expectNoSidewaysScroll(page, `${at}, the question`)
      await card.getByRole('radio').nth(step.ask.correct).click()
      await card.getByRole('button', { name: 'Check answer' }).click()
      await expect(page.getByRole('status', { name: 'Your answer' })).toBeVisible()
    } else {
      await page.getByRole('textbox').fill(step.answer)
      await page.getByRole('textbox').press('Enter')
      await expect(page.getByRole('textbox')).toHaveValue('')
    }
    await expectNoSidewaysScroll(page, at)
  }
}

for (const level of TASK_LEVELS) {
  test(`${level.title}: every task, the final challenge and level clear, with no sideways scroll`, async ({ page }) => {
    test.setTimeout(120_000)
    const tasks = level.tasks!
    await page.goto(`/level/${level.id}`)

    for (const [i, task] of tasks.entries()) {
      const where = `task ${i + 1} (${task.title})`
      await readPages(page, where)
      await doSteps(page, task.practice.objectives, where)

      await expect(page.getByRole('status', { name: 'Task done' })).toBeVisible()
      await expectNoSidewaysScroll(page, `${where}, task done`)
      await page.getByRole('button', { name: 'Next', exact: true }).click()

      if (level.knowledgeBreak && level.breakAfterTask === i + 1) {
        await expect(page.getByRole('heading', { name: 'Knowledge point' })).toBeVisible()
        await expectNoSidewaysScroll(page, 'the knowledge break')
        await page.getByRole('button', { name: 'Back to the lesson' }).click()
      }
    }

    if (level.test.kind !== 'challenge') throw new Error(`${level.id}: a task level ends with a challenge`)
    await expect(page.getByText('Final challenge').first()).toBeVisible()
    await doSteps(page, level.test.objectives, 'the final challenge')

    await expect(page.getByRole('status').filter({ hasText: 'Level clear!' })).toContainText(`+${level.xp} XP`)
    await expectNoSidewaysScroll(page, 'level clear')
  })
}
