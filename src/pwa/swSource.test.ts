import { CACHE_PREFIX, precacheFiles, PUBLIC_FILES, swSource, versionOf } from './swSource'

describe('precacheFiles', () => {
  it('lists the page, every built file and the public files', () => {
    const files = precacheFiles(['index.html', 'assets/index-abc.js', 'assets/index-abc.css', 'assets/font-x.woff2'])
    expect(files).toEqual(['/', '/assets/font-x.woff2', '/assets/index-abc.css', '/assets/index-abc.js', ...PUBLIC_FILES])
  })

  it('leaves out index.html (it is "/") and the worker itself', () => {
    const files = precacheFiles(['index.html', 'sw.js', 'assets/a.js'])
    expect(files).not.toContain('/index.html')
    expect(files).not.toContain('/sw.js')
  })
})

describe('versionOf', () => {
  it('is the same for the same build', () => {
    expect(versionOf(['/', '/assets/a.js'], '<html>a</html>')).toBe(versionOf(['/', '/assets/a.js'], '<html>a</html>'))
  })

  it('changes when a built file changes its name or the page changes', () => {
    const before = versionOf(['/', '/assets/a-111.js'], '<html>a</html>')
    expect(versionOf(['/', '/assets/a-222.js'], '<html>a</html>')).not.toBe(before)
    expect(versionOf(['/', '/assets/a-111.js'], '<html>b</html>')).not.toBe(before)
  })

  it('is 16 hex digits', () => {
    expect(versionOf(['/'], '')).toMatch(/^[0-9a-f]{16}$/)
  })
})

// The worker is plain browser JavaScript. Here it runs against small fakes of
// the browser's cache and events, to check what it keeps, serves and deletes.

type FakeResponse = { from: string }
type FakeRequest = { url: string; method: string; mode: string; cache?: string }
type Handler = (event: Record<string, unknown>) => void

function runWorker(version: string, files: string[], stored: Record<string, Record<string, FakeResponse>> = {}) {
  const handlers: Record<string, Handler> = {}
  const cacheStore: Record<string, Record<string, FakeResponse>> = stored
  const fetched: FakeRequest[] = []
  let online = true
  let claimed = false
  let skipped = false

  const caches = {
    open: async (name: string) => {
      const entries = (cacheStore[name] ??= {})
      return {
        addAll: async (requests: FakeRequest[]) => {
          for (const request of requests) {
            fetched.push(request)
            entries[request.url] = { from: `network:${request.url}` }
          }
        },
        match: async (file: string) => entries[file],
      }
    },
    keys: async () => Object.keys(cacheStore),
    delete: async (name: string) => delete cacheStore[name],
  }
  const self = {
    location: { origin: 'https://quest.example' },
    addEventListener: (type: string, handler: Handler) => {
      handlers[type] = handler
    },
    clients: { claim: async () => void (claimed = true) },
    skipWaiting: () => void (skipped = true),
  }
  class Request {
    url: string
    method = 'GET'
    mode = 'no-cors'
    cache?: string
    constructor(url: string, init: { cache?: string } = {}) {
      this.url = url
      this.cache = init.cache
    }
  }
  const fetch = async (request: FakeRequest): Promise<FakeResponse> => {
    if (!online) throw new TypeError('Failed to fetch')
    return { from: `network:${new URL(request.url).pathname}` }
  }
  const Response = { error: () => ({ from: 'error' }) }

  new Function('self', 'caches', 'fetch', 'Request', 'Response', swSource(version, files))(self, caches, fetch, Request, Response)

  /** Fire an event and wait for what the worker asked to wait for. */
  const fire = async (type: string, extra: Record<string, unknown> = {}) => {
    let work: Promise<unknown> = Promise.resolve()
    handlers[type]?.({ ...extra, waitUntil: (p: Promise<unknown>) => void (work = p) })
    await work
  }
  /** Ask the worker for an address. Returns null when it leaves the request to the browser. */
  const request = async (path: string, init: Partial<FakeRequest> = {}): Promise<FakeResponse | null> => {
    let answer: Promise<FakeResponse> | null = null
    const url = path.startsWith('http') ? path : `https://quest.example${path}`
    handlers.fetch?.({
      request: { url, method: 'GET', mode: 'no-cors', ...init },
      respondWith: (p: Promise<FakeResponse>) => void (answer = p),
    })
    return answer
  }

  return {
    cacheStore,
    fetched,
    fire,
    request,
    goOffline: () => void (online = false),
    claimed: () => claimed,
    skipped: () => skipped,
  }
}

const FILES = ['/', '/assets/index-abc.js', '/icon-192.png']

describe('the service worker', () => {
  it('install copies every file, fresh from the network, into this version’s cache', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('install')
    expect(Object.keys(worker.cacheStore[`${CACHE_PREFIX}v2`] ?? {})).toEqual(FILES)
    expect(worker.fetched.every((request) => request.cache === 'reload')).toBe(true)
  })

  it('does not take over by itself while an older version is running', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('install')
    expect(worker.skipped()).toBe(false)
  })

  it('takes over when the page says SKIP_WAITING, and only then', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('message', { data: { type: 'SOMETHING_ELSE' } })
    expect(worker.skipped()).toBe(false)
    await worker.fire('message', { data: { type: 'SKIP_WAITING' } })
    expect(worker.skipped()).toBe(true)
  })

  it('on taking over, deletes the caches of older versions and nothing else', async () => {
    const worker = runWorker('v2', FILES, {
      [`${CACHE_PREFIX}v1`]: { '/': { from: 'old' } },
      [`${CACHE_PREFIX}v0`]: {},
      'someone-elses-cache': {},
    })
    await worker.fire('install')
    await worker.fire('activate')
    expect(Object.keys(worker.cacheStore).sort()).toEqual([`${CACHE_PREFIX}v2`, 'someone-elses-cache'].sort())
    expect(worker.claimed()).toBe(true)
  })

  it('opens any page of the site from the copy, also offline', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('install')
    worker.goOffline()
    for (const path of ['/', '/map', '/level/w2-l4-dig-a-folder', '/no-such-page']) {
      expect(await worker.request(path, { mode: 'navigate' })).toEqual({ from: 'network:/' })
    }
  })

  it('serves built files from the copy', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('install')
    worker.goOffline()
    expect(await worker.request('/assets/index-abc.js')).toEqual({ from: 'network:/assets/index-abc.js' })
  })

  it('asks the network first for icons, and uses the copy offline', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('install')
    worker.cacheStore[`${CACHE_PREFIX}v2`]!['/icon-192.png'] = { from: 'copy' }
    expect(await worker.request('/icon-192.png')).toEqual({ from: 'network:/icon-192.png' })
    worker.goOffline()
    expect(await worker.request('/icon-192.png')).toEqual({ from: 'copy' })
  })

  it('leaves everything else to the browser: page view counting, other sites, anything sent', async () => {
    const worker = runWorker('v2', FILES)
    await worker.fire('install')
    expect(await worker.request('/_vercel/insights/script.js')).toBeNull()
    expect(await worker.request('/_vercel/insights/view', { method: 'POST' })).toBeNull()
    expect(await worker.request('https://other.example/assets/index-abc.js')).toBeNull()
    expect(await worker.request('/', { method: 'POST', mode: 'navigate' })).toBeNull()
    // A file opened in the address bar is a file, not a page of the site.
    expect(await worker.request('/og-image.png', { mode: 'navigate' })).toBeNull()
  })
})
