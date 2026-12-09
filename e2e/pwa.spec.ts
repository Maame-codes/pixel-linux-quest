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
    return document.fonts.check('600 20px "Pixelify Sans"') && document.fonts.check('20px "Atkinson Hyperlegible"')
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

test('a new version shows the update bar', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/_vercel/**', (route) => route.abort())
  // A browser in which a new version has been downloaded and is waiting.
  await page.addInitScript(() => {
    const waiting = { state: 'installed', postMessage: () => {}, addEventListener: () => {} }
    const fake = {
      controller: {},
      addEventListener: () => {},
      register: async () => ({ waiting, installing: null, update: async () => {}, addEventListener: () => {} }),
    }
    Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: () => fake })
  })
  await page.goto('/map')
  const bar = page.getByRole('status').filter({ hasText: 'A new version of Pixel Linux Quest is ready.' })
  await expect(bar).toBeVisible()
  await expect(page.getByRole('button', { name: 'Update now' })).toBeVisible()
  await expectClean(page, errors)

  await page.getByRole('button', { name: 'Later' }).click()
  await expect(bar).toBeHidden()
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
