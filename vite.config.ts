/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

import { precacheFiles, swSource, versionOf } from './src/pwa/swSource.ts'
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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrl(), serviceWorker()],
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
