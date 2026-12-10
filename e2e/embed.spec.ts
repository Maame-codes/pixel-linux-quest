import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The embed (/embed) inside an iframe on a page of another site, at the
// smallest size the README promises: 320 by 420.

// "Another site": a page at another address that frames the embed. The
// browser check that stops public pages from loading pages of this computer
// is switched off, because here the site under test is served by this computer.
const BLOG = 'http://blog.example/'
test.use({ launchOptions: { args: ['--disable-features=LocalNetworkAccessChecks'] } })

test('embed in a 320 by 420 iframe on another site', async ({ page, baseURL }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/_vercel/**', (route) => route.abort())
  await page.route(BLOG, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en"><head><title>A blog post</title></head>
        <body style="margin:0"><h1>My blog</h1>
        <iframe src="${baseURL}/embed?command=pwd" title="Pixel Linux Quest mini terminal: try a Linux command"
          width="320" height="420" style="border:0"></iframe></body></html>`,
    }),
  )
  await page.setViewportSize({ width: 800, height: 600 })
  await page.goto(BLOG)

  const frame = page.frame({ url: /\/embed/ })
  if (!frame) throw new Error('the iframe did not load')
  const embed = page.frameLocator('iframe')
  await expect(embed.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(embed.getByRole('link', { name: /Learn more at Pixel Linux Quest/ })).toHaveAttribute('target', '_blank')
  await frame.evaluate(() => document.fonts.ready)

  const sizes = () =>
    frame.evaluate(() => ({
      page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      screen: document.documentElement.clientWidth,
    }))
  const before = await sizes()
  expect(before.page, 'the embed is wider than its frame').toBeLessThanOrEqual(before.screen)

  // A mistake, then the answer.
  const input = embed.getByRole('textbox')
  await input.fill('pwdd')
  await input.press('Enter')
  await input.fill('pwd')
  await input.press('Enter')
  await expect(embed.getByText('Solved!')).toBeVisible()
  await expect(embed.getByRole('button', { name: 'Try another' })).toBeVisible()

  const after = await sizes()
  expect(after.page, 'the solved embed is wider than its frame').toBeLessThanOrEqual(after.screen)

  const scan = await new AxeBuilder({ page }).include('iframe').analyze()
  expect(scan.violations.map((v) => v.id), 'axe accessibility violations').toEqual([])

  // Nothing is saved in the reader's browser.
  expect(await frame.evaluate(() => Object.keys(localStorage))).toEqual([])
  expect(errors, 'JavaScript errors on the page').toEqual([])
})

test('embed with storage blocked', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/_vercel/**', (route) => route.abort())
  // What a browser that blocks third-party storage does: touching it throws.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      },
    })
  })
  await page.goto('/embed')
  const input = page.getByRole('textbox')
  await input.fill('ls snacks')
  await input.press('Enter')
  await expect(page.getByText('Solved!')).toBeVisible()
  expect(errors, 'JavaScript errors on the page').toEqual([])
})

test('embed starts no service worker, and opens when the site already has one', async ({ page }) => {
  await page.route('**/_vercel/**', (route) => route.abort())
  const workers = () => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)

  await page.goto('/embed', { waitUntil: 'load' })
  await expect(page.getByRole('heading', { level: 1, name: 'Try a Linux command' })).toBeVisible()
  // The site registers its worker right after "load": give it time to (not) happen.
  await page.waitForTimeout(1000)
  expect(await workers(), 'the embed registered a service worker').toBe(0)

  // A reader who has visited the site has its worker: it serves /embed too.
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto('/embed?command=pwd')
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
  await page.getByRole('textbox').fill('pwd')
  await page.getByRole('textbox').press('Enter')
  await expect(page.getByText('Solved!')).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key !== 'plq.progress'))).toEqual([])
})
