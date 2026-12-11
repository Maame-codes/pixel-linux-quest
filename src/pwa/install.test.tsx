import { act, fireEvent, render, screen } from '@testing-library/react'

import { InstallSettings } from '../components/InstallSettings'
import { UpdatePrompt } from '../components/UpdatePrompt'
import { createInstaller, isIos, isStandalone } from './install'
import type { AutoUpdate } from './autoUpdate'
import { createUpdater, type ContainerLike, type WorkerLike } from './update'

/** The automatic updater in the state where it asks: the bar is wanted. */
const ASKING: AutoUpdate = { start: () => () => {}, asking: () => true, subscribe: () => () => {} }
/** ...and in the usual state, where it does not. */
const QUIET: AutoUpdate = { start: () => () => {}, asking: () => false, subscribe: () => () => {} }

/** A window that only keeps event listeners, and can fire them. */
function fakeWindow() {
  const listeners: Record<string, ((event: Event) => void)[]> = {}
  return {
    addEventListener: (type: string, listener: (event: Event) => void) => void (listeners[type] ??= []).push(listener),
    fire: (type: string, event: object) => {
      for (const listener of listeners[type] ?? []) listener(event as Event)
    },
  }
}

function offer() {
  return { preventDefault: vi.fn(), prompt: vi.fn(async () => undefined) }
}

const IPHONE = 'Mozilla/5.0 (iPhone; Cpu iPhone Os 18_0 like Mac Os x) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac Os x 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'

describe('the installer', () => {
  it('cannot install until the browser offers', () => {
    const installer = createInstaller()
    installer.listen(fakeWindow())
    expect(installer.canInstall()).toBe(false)
  })

  it('keeps the browser’s offer and stops its own banner', () => {
    const installer = createInstaller()
    const win = fakeWindow()
    installer.listen(win)
    const event = offer()
    win.fire('beforeinstallprompt', event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(installer.canInstall()).toBe(true)
  })

  it('install opens the browser’s dialog once, then the offer is used up', async () => {
    const installer = createInstaller()
    const win = fakeWindow()
    installer.listen(win)
    const event = offer()
    win.fire('beforeinstallprompt', event)
    await installer.install()
    await installer.install()
    expect(event.prompt).toHaveBeenCalledTimes(1)
    expect(installer.canInstall()).toBe(false)
  })

  it('has nothing to install after the app was installed', () => {
    const installer = createInstaller()
    const win = fakeWindow()
    installer.listen(win)
    win.fire('beforeinstallprompt', offer())
    win.fire('appinstalled', {})
    expect(installer.canInstall()).toBe(false)
  })

  it('does not break when the browser refuses to show the dialog', async () => {
    const installer = createInstaller()
    const win = fakeWindow()
    installer.listen(win)
    win.fire('beforeinstallprompt', { preventDefault: () => {}, prompt: async () => Promise.reject(new Error('no')) })
    await expect(installer.install()).resolves.toBeUndefined()
  })
})

describe('isIos', () => {
  it('knows an iPhone', () => expect(isIos({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true))
  it('knows an iPad that says it is a Mac', () => expect(isIos({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true))
  it('knows a real Mac is not one', () => expect(isIos({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false))
  it('knows an Android phone is not one', () => expect(isIos({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false))
})

describe('isStandalone', () => {
  it('is false in a browser tab', () => {
    expect(isStandalone({ matchMedia: () => ({ matches: false }) }, {})).toBe(false)
    expect(isStandalone({}, {})).toBe(false)
  })
  it('is true in an installed app', () => {
    expect(isStandalone({ matchMedia: () => ({ matches: true }) }, {})).toBe(true)
  })
  it('is true from the home screen of an iPhone', () => {
    expect(isStandalone({ matchMedia: () => ({ matches: false }) }, { standalone: true })).toBe(true)
  })
})

describe('InstallSettings', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows nothing where the site cannot be installed', () => {
    const { container } = render(<InstallSettings source={createInstaller()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows Install as an app once the browser offers, and opens the browser’s dialog', () => {
    const installer = createInstaller()
    const win = fakeWindow()
    installer.listen(win)
    render(<InstallSettings source={installer} />)
    const event = offer()
    act(() => win.fire('beforeinstallprompt', event))
    fireEvent.click(screen.getByRole('button', { name: 'Install as an app' }))
    expect(event.prompt).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Install as an app' })).not.toBeInTheDocument()
  })

  it('shows the Share steps on an iPhone', () => {
    vi.stubGlobal('navigator', { userAgent: IPHONE, maxTouchPoints: 5 })
    render(<InstallSettings source={createInstaller()} />)
    expect(screen.getByText(/tap Share, then Add to Home Screen/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows nothing when the site already runs as an app', () => {
    vi.stubGlobal('navigator', { userAgent: IPHONE, maxTouchPoints: 5, standalone: true })
    const { container } = render(<InstallSettings source={createInstaller()} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('UpdatePrompt', () => {
  async function waitingUpdate() {
    const messages: unknown[] = []
    const waiting: WorkerLike = { state: 'installed', postMessage: (m) => void messages.push(m), addEventListener: () => {} }
    const container: ContainerLike = {
      controller: {},
      register: async () => ({ waiting, installing: null, update: async () => undefined, addEventListener: () => {} }),
      addEventListener: () => {},
    }
    const updater = createUpdater()
    await updater.start(container, () => {})
    return { updater, messages }
  }

  it('shows nothing when there is no new version', () => {
    const { container } = render(<UpdatePrompt source={createUpdater()} auto={QUIET} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows nothing for a waiting version until the automatic updater asks', async () => {
    const { updater } = await waitingUpdate()
    const { container } = render(<UpdatePrompt source={updater} auto={QUIET} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('says a new version is ready, and Update now switches to it', async () => {
    const { updater, messages } = await waitingUpdate()
    render(<UpdatePrompt source={updater} auto={ASKING} />)
    expect(screen.getByRole('status')).toHaveTextContent('A new version of Pixel Linux Quest is ready.')
    fireEvent.click(screen.getByRole('button', { name: 'Update now' }))
    expect(messages).toEqual([{ type: 'SKIP_WAITING' }])
    expect(screen.getByRole('button', { name: 'Update now' })).toBeDisabled()
  })

  it('Later hides it without updating', async () => {
    const { updater, messages } = await waitingUpdate()
    render(<UpdatePrompt source={updater} auto={ASKING} />)
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(messages).toEqual([])
  })

  it('has no em dash in its text', async () => {
    const { updater } = await waitingUpdate()
    render(<UpdatePrompt source={updater} auto={ASKING} />)
    expect(screen.getByRole('status').textContent).not.toContain('—')
  })
})
