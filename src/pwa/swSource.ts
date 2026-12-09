// The service worker that lets the site be installed and opened offline.
// It is written out as /sw.js when the site is built (see vite.config.ts).
// This file has no browser or Node code in it, only text and pure functions,
// so the build and the tests can both use it.
//
// How a player gets a new version, and never stays on an old one:
//   1. Every build has its own VERSION, so a deploy changes /sw.js.
//   2. The browser fetches /sw.js again on each visit, sees the change and
//      installs the new worker next to the old one, filling a new cache.
//   3. The page shows "A new version is ready" (src/pwa/update.ts). UPDATE NOW
//      tells the new worker to take over, and the page reloads. Without the
//      click, it takes over once every tab of the site is closed.
//   4. On taking over, the new worker deletes every older cache.

/** Files from public/ that the installed app needs: icons and the manifest. */
export const PUBLIC_FILES = [
  '/manifest.webmanifest',
  '/favicon.svg',
  '/favicon-32.png',
  '/favicon-192.png',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
]

/** The page itself. Every address of the site is this one page (see vercel.json). */
export const SHELL = '/'

/** Cache names start with this, so old ones can be found and deleted. */
export const CACHE_PREFIX = 'plq-app-'

/**
 * Everything to keep for offline use: the page, the built files and the
 * public files. `built` are file names from the build, like "assets/index-abc.js".
 */
export function precacheFiles(built: string[]): string[] {
  const assets = built
    .filter((name) => name !== 'index.html' && name !== 'sw.js')
    .map((name) => `/${name}`)
    .sort()
  return [SHELL, ...assets, ...PUBLIC_FILES]
}

function fnv1a(text: string, seed: number): string {
  let hash = seed
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * A short name for one build. Built file names carry a hash of their
 * content, and index.html names them, so any change to the site changes it.
 */
export function versionOf(files: string[], indexHtml: string): string {
  const text = `${files.join('\n')}\n${indexHtml}`
  return fnv1a(text, 0x811c9dc5) + fnv1a(text, 0x01234567)
}

/** The text of /sw.js for one build. */
export function swSource(version: string, files: string[]): string {
  return `// Pixel Linux Quest service worker. Written by the build: do not edit.
// It keeps a copy of the site so it opens offline. It sends nothing anywhere.
const VERSION = ${JSON.stringify(version)}
const CACHE = ${JSON.stringify(CACHE_PREFIX)} + VERSION
const SHELL = ${JSON.stringify(SHELL)}
const FILES = ${JSON.stringify(files)}

// Install: copy every file into this version's own cache, fresh from the
// network. If one is missing, the install fails and the old version stays.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  )
})

// Take over: delete the caches of older versions, then serve open pages.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((name) => name.startsWith(${JSON.stringify(CACHE_PREFIX)}) && name !== CACHE).map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

// The page asks the waiting worker to take over (UPDATE NOW).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

function fromCache(file) {
  return caches.open(CACHE).then((cache) => cache.match(file))
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Opening any page of the site: they are all the one page.
  // (An address with a file extension is a file, not a page.)
  const isFile = url.pathname.startsWith('/assets/') || /\\.[A-Za-z0-9]+$/.test(url.pathname)
  if (request.mode === 'navigate' && !isFile) {
    event.respondWith(fromCache(SHELL).then((cached) => cached || fetch(request)))
    return
  }

  // Anything this worker did not copy (page view counting, for one) goes to
  // the network untouched.
  if (!FILES.includes(url.pathname)) return

  // Built files have a hash of their content in the name: a copy never goes stale.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(fromCache(url.pathname).then((cached) => cached || fetch(request)))
    return
  }

  // Icons and the manifest keep their names, so ask the network first and
  // fall back on the copy when offline.
  event.respondWith(fetch(request).catch(() => fromCache(url.pathname).then((cached) => cached || Response.error())))
})
`
}
