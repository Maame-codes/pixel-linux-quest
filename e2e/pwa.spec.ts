import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Install as an app: the manifest, opening the site offline, and the two
// pieces of interface (the update bar and INSTALL in settings).

type Manifest = { name: string; start_url: string; display: string; icons: { src: string; sizes: string; purpose: string }[] }

/** The same three checks every page gets in pages.spec.ts. */
async function expectClean(page: Page, errors: string[]): Promise<void> {
  await page.evaluate(() => document.fonts.ready)
  const width = await page.evaluate(() => ({
    page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    screen: document.documentElement.clientWidth,
  }))
  expect(width.page, 'page is wider than the screen').toBeLessThanOrEqual(width.screen)
  const scan = await new AxeBuilder({ page }).analyze()
  expect(
    scan.violations.map((v) => `${v.id}: ${v.nodes.map((node) => node.target.join(' ')).join(', ')}`),
    'axe accessibility violations',
  ).toEqual([])
  expect(errors, 'JavaScript errors on the page').toEqual([])
}

test('the manifest names the app and its icons exist', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe('/manifest.webmanifest')
  const manifest = (await (await request.get('/manifest.webmanifest')).json()) as Manifest
  expect(manifest.name).toBe('Pixel Linux Quest')
  expect(manifest.start_url).toBe('/')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.map((icon) => `${icon.sizes} ${icon.purpose}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable'])
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src)
    expect(response.status(), icon.src).toBe(200)
    expect(response.headers()['content-type']).toContain('image/png')
  }
})

test('the site opens offline after the first visit, deep links too', async ({ page, context }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.locator('#root')).toContainText(/Press start/)
  // The worker has copied the site and serves this page.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)

  await context.setOffline(true)
  await page.goto('/map')
  await expect(page.locator('#root')).toContainText(/Penguin Island/i)
  await page.goto('/level/w2-l4-dig-a-folder')
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible()
  // The fonts came from the copy as well.
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return document.fonts.check('700 20px "Chakra Petch"') && document.fonts.check('20px "Atkinson Hyperlegible"')
  })
  expect(fonts).toBe(true)
})

test('the worker leaves page view counting alone', async ({ page }) => {
  const counted: string[] = []
  await page.route('**/_vercel/**', (route) => {
    counted.push(new URL(route.request().url()).pathname)
    return route.abort()
  })
  await page.goto('/')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.reload()
  await expect(page.locator('#root')).toContainText(/Press start/)
  // Once per page load, exactly as without the worker.
  expect(counted).toEqual(['/_vercel/insights/script.js', '/_vercel/insights/script.js'])
})

/**
 * A browser in which a new version has been downloaded and is waiting.
 * Messages to the waiting worker are kept in sessionStorage, which outlives a
 * reload. With `takesOver`, SKIP_WAITING makes the worker take over, as the
 * real one does, and the page then reloads itself. With `later`, the page
 * opens with no new version, and `newVersionArrives` downloads one.
 */
async function withWaitingVersion(page: Page, options: { takesOver?: boolean; later?: boolean } = {}) {
  await page.addInitScript(({ takesOver, later }) => {
    const changed: (() => void)[] = []
    const found: (() => void)[] = []
    const installed: (() => void)[] = []
    sessionStorage.setItem('test.loads', String(Number(sessionStorage.getItem('test.loads') ?? '0') + 1))
    const waiting = {
      state: 'installed',
      postMessage: (message: { type: string }) => {
        sessionStorage.setItem('test.messages', (sessionStorage.getItem('test.messages') ?? '') + message.type + ';')
        if (takesOver) for (const listener of changed) listener()
      },
      addEventListener: (_type: string, listener: () => void) => void installed.push(listener),
    }
    const registration = {
      waiting: later ? null : waiting,
      installing: null as typeof waiting | null,
      update: async () => {},
      addEventListener: (_type: string, listener: () => void) => void found.push(listener),
    }
    ;(window as unknown as { newVersionArrives: () => void }).newVersionArrives = () => {
      registration.installing = waiting
      for (const listener of found) listener()
      for (const listener of installed) listener()
    }
    const fake = {
      controller: {},
      addEventListener: (type: string, listener: () => void) => {
        if (type === 'controllerchange') changed.push(listener)
      },
      register: async () => registration,
    }
    Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: () => fake })
  }, { takesOver: options.takesOver ?? false, later: options.later ?? false })
}

/** A new version finishes downloading while the page is open. */
const newVersionArrives = (page: Page) =>
  page.evaluate(() => (window as unknown as { newVersionArrives: () => void }).newVersionArrives())

const messages = (page: Page) => page.evaluate(() => sessionStorage.getItem('test.messages') ?? '')
/** How many times the page has loaded. -1 while it is in the middle of loading again. */
const loads = (page: Page) => page.evaluate(() => Number(sessionStorage.getItem('test.loads') ?? '0')).catch(() => -1)
const updateBar = (page: Page) => page.getByRole('status').filter({ hasText: 'A new version of Pixel Linux Quest is ready.' })

test('a new version is applied silently when nothing is in progress', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/_vercel/**', (route) => route.abort())
  await withWaitingVersion(page)
  await page.goto('/map')
  await expect.poll(() => messages(page)).toBe('SKIP_WAITING;')
  await expect(updateBar(page)).toBeHidden()
  await expectClean(page, errors)
})

test('a new version reloads the page once, and never a second time by itself', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  // Something saved, to see that the reload keeps it.
  await page.addInitScript(() => {
    if (!localStorage.getItem('plq.highScores')) localStorage.setItem('plq.highScores', JSON.stringify({ snake: 50 }))
  })
  await withWaitingVersion(page, { takesOver: true })
  await page.goto('/map')
  // The page reloaded itself once for the update...
  await expect.poll(() => loads(page)).toBe(2)
  // ...and the page it came back as does not do it again: it asks.
  await expect(updateBar(page)).toBeVisible()
  expect(await loads(page)).toBe(2)
  expect(await messages(page)).toBe('SKIP_WAITING;')
  expect(await page.evaluate(() => localStorage.getItem('plq.highScores'))).toBe(JSON.stringify({ snake: 50 }))
})

test('inside a level a new version waits, and is applied when the learner leaves the level', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await withWaitingVersion(page)
  await page.goto('/level/w2-l4-dig-a-folder')
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText(/^The lesson, 2 of/)).toBeVisible()
  expect(await messages(page)).toBe('')
  await expect(updateBar(page)).toBeHidden()

  await page.getByRole('link', { name: 'Back to map' }).click()
  await expect(page).toHaveURL(/\/map$/)
  await expect.poll(() => messages(page)).toBe('SKIP_WAITING;')
})

test('a sandbox that was only opened does not hold a new version back', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await withWaitingVersion(page)
  await page.goto('/sandbox')
  await expect.poll(() => messages(page)).toBe('SKIP_WAITING;')
})

test('a sandbox session with typed history holds a new version back until the page is left', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await withWaitingVersion(page, { later: true })
  await page.goto('/sandbox')
  const input = page.getByRole('textbox')
  await input.fill('ls')
  await input.press('Enter')
  await newVersionArrives(page)
  // Well past the moment an idle page would have applied it.
  await page.waitForTimeout(2000)
  expect(await messages(page)).toBe('')

  // Leaving the sandbox by a link of the site: now it is applied.
  await page.getByRole('link', { name: 'Pixel Linux Quest' }).first().click()
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(() => messages(page)).toBe('SKIP_WAITING;')
})

test('a Break Room game in play holds a new version back until the game is left', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await withWaitingVersion(page, { later: true })
  await page.goto('/break')
  await page.getByRole('button', { name: 'Play Packet Snake' }).click()
  const game = page.getByRole('region', { name: 'Packet Snake' })
  await game.getByRole('button', { name: 'Start' }).click()
  await expect(game.getByRole('button', { name: 'Start' })).toBeHidden()
  await newVersionArrives(page)
  // Well past the moment an idle page would have applied it.
  await page.waitForTimeout(2000)
  expect(await messages(page)).toBe('')
  await expect(updateBar(page)).toBeHidden()

  await page.getByRole('link', { name: 'Pixel Linux Quest' }).first().click()
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(() => messages(page)).toBe('SKIP_WAITING;')
})

test('the update bar shows only after a new version has waited 30 minutes during one activity', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  await page.clock.install()
  await withWaitingVersion(page)
  await page.goto('/level/w2-l4-dig-a-folder')
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible()

  await page.clock.fastForward('29:00')
  await expect(updateBar(page)).toBeHidden()
  await page.clock.fastForward('02:00')
  await expect(updateBar(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Update now' })).toBeVisible()
  expect(await messages(page)).toBe('')

  await page.getByRole('button', { name: 'Later' }).click()
  await expect(updateBar(page)).toBeHidden()
  // Later is not never: it is applied when the learner leaves the level.
  await page.getByRole('link', { name: 'Back to map' }).click()
  await expect.poll(() => messages(page)).toBe('SKIP_WAITING;')
})

test('settings offer Install as an app when the browser can install', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/_vercel/**', (route) => route.abort())
  await page.goto('/map')
  await expect(page.locator('#root')).toContainText(/Penguin Island/i)
  await page.evaluate(() => {
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {
        document.body.dataset.installAsked = 'yes'
      },
    })
    window.dispatchEvent(offer)
  })
  await page.getByRole('button', { name: 'Settings' }).click()
  const install = page.getByRole('button', { name: 'Install as an app' })
  await expect(install).toBeVisible()
  await expectClean(page, errors)

  await install.click()
  await expect(page.locator('body')).toHaveAttribute('data-install-asked', 'yes')
  await expect(install).toBeHidden()
})
