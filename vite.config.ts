/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, runnerImport, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

import { precacheFiles, swSource, versionOf } from './src/pwa/swSource.ts'
import { robotsTxt, sitemapPaths, sitemapXml } from './src/seo/sitemap.ts'
import { SITE_URL } from './src/site.ts'
import { textScale } from './src/styles/textScale.ts'

/** Fills %SITE_URL% in index.html (link preview tags need absolute URLs). */
function siteUrl(): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
  }
}

/**
 * Writes /sw.js at the end of a build: the service worker, with the list of
 * built files to keep for offline use and a version that changes with every
 * change to the site (src/pwa/swSource.ts).
 */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html']
      if (!index || index.type !== 'asset') throw new Error('service-worker: index.html is not in the build')
      const files = precacheFiles(Object.keys(bundle))
      const version = versionOf(files, String(index.source))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: swSource(version, files) })
    },
  }
}

/**
 * Writes /robots.txt and /sitemap.xml at the end of a build, for search
 * engines (src/seo/sitemap.ts). The pages come from the routes in
 * src/App.tsx, so a new page is listed by itself. It comes after the service
 * worker in the plugin list on purpose: the two files are not kept for
 * offline use, as only search engines read them. The levels and the try-it
 * pages are loaded here, during the build, and not imported at the top:
 * this file is also read for every test run and by the dev server.
 */
function searchEngineFiles(): Plugin {
  let root = process.cwd()
  return {
    name: 'search-engine-files',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      root = config.root
    },
    async generateBundle() {
      const content = { root, configFile: false as const, logLevel: 'silent' as const }
      const levels = await runnerImport<{ LEVELS: { id: string }[] }>(resolve(root, 'src/content/levels/index.ts'), content)
      const tryIt = await runnerImport<{ TRY_WORLDS: { world: number }[] }>(resolve(root, 'src/content/tryIt.ts'), content)
      const appSource = readFileSync(resolve(root, 'src/App.tsx'), 'utf8')
      const paths = sitemapPaths(appSource, {
        levelIds: levels.module.LEVELS.map((level) => level.id),
        tryWorlds: tryIt.module.TRY_WORLDS.map((entry) => entry.world),
      })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(SITE_URL) })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(SITE_URL, paths) })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrl(), serviceWorker(), searchEngineFiles()],
  // The "Text size" setting: every px font size is multiplied by a CSS variable.
  css: { postcss: { plugins: [textScale()] } },
  test: {
    globals: true,
    // Browser checks in e2e/ belong to Playwright (npm run test:e2e).
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: './src/vitest-setup.ts',
    css: true,
  },
})
