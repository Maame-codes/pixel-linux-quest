import { expect, test, type Locator, type Page } from '@playwright/test'

// The terminal box and long output: after a command, the learner must see
// the command and the first lines it printed without scrolling back.

test.beforeEach(async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await page.goto('/sandbox')
})

async function run(page: Page, line: string): Promise<void> {
  await page.getByRole('textbox').fill(line)
  await page.getByRole('textbox').press('Enter')
  await expect(page.getByRole('textbox')).toHaveValue('')
}

/** The box that scrolls, and where the last line that reads `text` is inside it. */
async function place(page: Page, line: Locator) {
  const screen = page.getByRole('log').locator('..')
  const box = (await screen.boundingBox())!
  const at = (await line.boundingBox())!
  return {
    box,
    viewport: page.viewportSize()!.height,
    // Whole line inside the box, top and bottom (1px for rounding).
    inside: at.y >= box.y - 1 && at.y + at.height <= box.y + box.height + 1,
    fromTop: at.y - box.y,
  }
}

test('output that fits on the screen is shown whole, with the command above it and the input under it', async ({ page }) => {
  // Fill the scrollback first, so the box is already scrolling.
  for (let i = 0; i < 12; i++) await run(page, 'pwd')
  await run(page, 'ls -l /')

  const log = page.getByRole('log')
  const command = await place(page, log.getByText(/ls -l \/$/).last())
  expect(command.inside, 'the command line is inside the box').toBe(true)
  const first = await place(page, log.getByText(/^total \d+$/).last())
  expect(first.inside, 'the first line of the output is inside the box').toBe(true)
  const input = await place(page, page.getByRole('textbox'))
  expect(input.inside, 'the input row is inside the box').toBe(true)
  expect(command.box.height, 'the box is not taller than the screen').toBeLessThanOrEqual(command.viewport)
})

test('output longer than the screen starts at the command, and the box stays inside the screen', async ({ page }) => {
  for (let i = 0; i < 12; i++) await run(page, 'pwd')
  await run(page, 'find /')

  const log = page.getByRole('log')
  const command = await place(page, log.getByText(/\$ find \/$/).last())
  expect(command.inside, 'the command line is inside the box').toBe(true)
  // The command is the first thing in the box: only the padding is above it.
  expect(command.fromTop).toBeLessThan(40)
  expect(command.box.height, 'the box is not taller than the screen').toBeLessThanOrEqual(command.viewport)

  // The rest is still there, by scrolling.
  const screen = log.locator('..')
  const scroll = await screen.evaluate((el) => ({ all: el.scrollHeight, shown: el.clientHeight }))
  expect(scroll.all).toBeGreaterThan(scroll.shown)
})
