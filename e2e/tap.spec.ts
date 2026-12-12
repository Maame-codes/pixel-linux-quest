import { expect, test } from '@playwright/test'

// Tap to build: the row of pieces under the terminal, on touch screens only.
// The checks that every level passes at 390px (pages.spec.ts) already run
// with the row showing, so its width and accessibility are covered there.

async function openChallenge(page: import('@playwright/test').Page) {
  await page.route('**/_vercel/**', (route) => route.abort())
  // A level that is a lesson, then one terminal quest, with mkdir and cd.
  await page.goto('/level/w3-l1-copy-and-move')
  const start = page.getByRole('button', { name: 'Start quest', exact: true })
  const next = page.getByRole('button', { name: 'Next', exact: true })
  for (let i = 0; i < 12 && !(await start.isVisible()); i++) await next.click()
  await start.click()
  await expect(page.getByRole('textbox')).toBeVisible()
}

test('on a touch screen, tapping pieces builds a command and runs it', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-390', 'touch screens only')
  await openChallenge(page)
  const row = page.getByRole('group', { name: 'Tap to build a command' })
  await expect(row).toBeVisible()

  await row.getByRole('button', { name: /^mkdir, command/ }).tap()
  const input = page.getByRole('textbox')
  await expect(input).toHaveValue('mkdir ')
  // Typing still works after a tap.
  // (focus, then type: pressSequentially would move the caret to the start itself)
  await input.focus()
  await page.keyboard.type('treasure')
  await expect(input).toHaveValue('mkdir treasure')
  await page.getByRole('button', { name: 'Run' }).tap()
  await row.getByRole('button', { name: /^cd, command/ }).tap()
  await row.getByRole('button', { name: /^treasure\/, folder/ }).tap()
  await expect(input).toHaveValue('cd treasure/')
  await page.getByRole('button', { name: 'Run' }).tap()
  await expect(page.getByRole('log')).toContainText('pip@island:~$ cd treasure/')
  await expect(page.locator('label[for="terminal-input"]')).toHaveText('pip@island:~/treasure$')

  // Every piece is big enough to tap, and nothing is wider than the screen.
  const sizes = await row.getByRole('button').evaluateAll((buttons) =>
    buttons.map((b) => ({ text: b.textContent, height: b.getBoundingClientRect().height, right: b.getBoundingClientRect().right })),
  )
  expect(sizes.length).toBeGreaterThan(5)
  for (const size of sizes) {
    expect(size.height, `${size.text} height`).toBeGreaterThanOrEqual(44)
    expect(size.right, `${size.text} right edge`).toBeLessThanOrEqual(390)
  }
})

test('on a touch screen, the row can be turned off and on, and the choice is kept', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-390', 'touch screens only')
  await openChallenge(page)
  const row = page.getByRole('group', { name: 'Tap to build a command' })
  await page.getByRole('button', { name: 'Hide tap pieces' }).tap()
  await expect(row).toBeHidden()
  // The choice is saved in the browser: it is still off when the level is opened again.
  await openChallenge(page)
  await expect(row).toBeHidden()
  await page.getByRole('button', { name: 'Show tap pieces' }).tap()
  await expect(row).toBeVisible()
})

test('with a mouse, there is no row and no switch', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1280', 'not a touch screen')
  await openChallenge(page)
  await expect(page.getByRole('group', { name: 'Tap to build a command' })).toBeHidden()
  await expect(page.getByText('Hide tap pieces')).toBeHidden()
})
