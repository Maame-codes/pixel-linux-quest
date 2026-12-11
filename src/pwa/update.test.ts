import { createUpdater, type ContainerLike, type RegistrationLike, type WorkerLike } from './update'

type FakeWorker = WorkerLike & { messages: unknown[]; setState: (state: string) => void }

function fakeWorker(state: string): FakeWorker {
  const listeners: (() => void)[] = []
  const worker: FakeWorker = {
    state,
    messages: [],
    postMessage: (message) => void worker.messages.push(message),
    addEventListener: (_type, listener) => void listeners.push(listener),
    setState: (next) => {
      worker.state = next
      for (const listener of listeners) listener()
    },
  }
  return worker
}

function fakeBrowser(options: { controlled: boolean; waiting?: FakeWorker | null; registerFails?: boolean }) {
  const found: (() => void)[] = []
  const changed: (() => void)[] = []
  const visible: (() => void)[] = []
  let updates = 0
  const registration: RegistrationLike = {
    waiting: options.waiting ?? null,
    installing: null,
    update: async () => void updates++,
    addEventListener: (_type, listener) => void found.push(listener),
  }
  const registered: string[] = []
  const container: ContainerLike = {
    controller: options.controlled ? {} : null,
    register: async (url) => {
      registered.push(url)
      if (options.registerFails) throw new Error('no service worker here')
      return registration
    },
    addEventListener: (_type, listener) => void changed.push(listener),
  }
  const doc = {
    visibilityState: 'visible',
    addEventListener: (_type: 'visibilitychange', listener: () => void) => void visible.push(listener),
  }
  return {
    container,
    doc,
    registered,
    updates: () => updates,
    /** The browser found a new version and starts installing it. */
    newVersion: (worker: FakeWorker) => {
      registration.installing = worker
      for (const listener of found) listener()
    },
    controllerChanged: () => {
      for (const listener of changed) listener()
    },
    show: (state: string) => {
      doc.visibilityState = state
      for (const listener of visible) listener()
    },
  }
}

describe('the updater', () => {
  it('registers /sw.js', async () => {
    const browser = fakeBrowser({ controlled: false })
    await createUpdater().start(browser.container, () => {})
    expect(browser.registered).toEqual(['/sw.js'])
  })

  it('says nothing on a first visit: the first worker is not an update', async () => {
    const browser = fakeBrowser({ controlled: false })
    const updater = createUpdater()
    const reload = vi.fn()
    await updater.start(browser.container, reload)
    const first = fakeWorker('installing')
    browser.newVersion(first)
    first.setState('installed')
    first.setState('activated')
    browser.controllerChanged()
    expect(updater.ready()).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })

  it('is ready once a new version has finished downloading', async () => {
    const browser = fakeBrowser({ controlled: true })
    const updater = createUpdater()
    const heard = vi.fn()
    updater.subscribe(heard)
    await updater.start(browser.container, () => {})
    const next = fakeWorker('installing')
    browser.newVersion(next)
    expect(updater.ready()).toBe(false)
    next.setState('installed')
    expect(updater.ready()).toBe(true)
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('is ready straight away when a new version was already waiting', async () => {
    const browser = fakeBrowser({ controlled: true, waiting: fakeWorker('installed') })
    const updater = createUpdater()
    await updater.start(browser.container, () => {})
    expect(updater.ready()).toBe(true)
  })

  it('apply tells the waiting worker to take over, and reloads once it has', async () => {
    const waiting = fakeWorker('installed')
    const browser = fakeBrowser({ controlled: true, waiting })
    const updater = createUpdater()
    const reload = vi.fn()
    await updater.start(browser.container, reload)
    updater.apply()
    expect(waiting.messages).toEqual([{ type: 'SKIP_WAITING' }])
    expect(reload).not.toHaveBeenCalled()
    browser.controllerChanged()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('apply just reloads when another tab already switched to the new version', async () => {
    const waiting = fakeWorker('installed')
    const browser = fakeBrowser({ controlled: true, waiting })
    const updater = createUpdater()
    const reload = vi.fn()
    await updater.start(browser.container, reload)
    waiting.setState('activated')
    browser.controllerChanged()
    // No reload behind the player's back in this tab.
    expect(reload).not.toHaveBeenCalled()
    updater.apply()
    expect(waiting.messages).toEqual([])
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('apply does nothing when there is no new version', async () => {
    const browser = fakeBrowser({ controlled: true })
    const updater = createUpdater()
    const reload = vi.fn()
    await updater.start(browser.container, reload)
    updater.apply()
    expect(reload).not.toHaveBeenCalled()
  })

  it('asks for a new version when the player comes back to the tab', async () => {
    const browser = fakeBrowser({ controlled: true })
    await createUpdater().start(browser.container, () => {}, browser.doc)
    browser.show('hidden')
    expect(browser.updates()).toBe(0)
    browser.show('visible')
    expect(browser.updates()).toBe(1)
  })

  it('carries on quietly when the browser refuses the worker', async () => {
    const browser = fakeBrowser({ controlled: false, registerFails: true })
    const updater = createUpdater()
    await expect(updater.start(browser.container, () => {})).resolves.toBeUndefined()
    expect(updater.ready()).toBe(false)
  })
})

describe('the updater, with the site open in two tabs', () => {
  it('is ready, and apply just reloads, when another tab switched to the new version', async () => {
    const browser = fakeBrowser({ controlled: true })
    const updater = createUpdater()
    let reloads = 0
    let told = 0
    updater.subscribe(() => void told++)
    await updater.start(browser.container, () => void reloads++, browser.doc)
    expect(updater.ready()).toBe(false)

    // The other tab applied the update: the new worker is in charge of this page too.
    browser.controllerChanged()
    expect(updater.ready()).toBe(true)
    expect(told).toBe(1)
    expect(reloads).toBe(0)

    updater.apply()
    expect(reloads).toBe(1)
  })

  it('a first visit is not that: the first worker taking over means nothing', async () => {
    const browser = fakeBrowser({ controlled: false })
    const updater = createUpdater()
    let reloads = 0
    await updater.start(browser.container, () => void reloads++, browser.doc)
    browser.controllerChanged()
    expect(updater.ready()).toBe(false)
    updater.apply()
    expect(reloads).toBe(0)
  })
})
