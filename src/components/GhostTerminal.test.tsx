import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ghostTimes, START_DELAY_MS } from '../game/ghostPlayer'
import { GhostTerminal } from './GhostTerminal'

function show() {
  return render(
    <MemoryRouter>
      <GhostTerminal startHref="/intro" />
    </MemoryRouter>,
  )
}

const ghost = (container: HTMLElement) => container.querySelector('[data-ghost]') as HTMLElement

function run(command: string) {
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: command } })
  fireEvent.submit(input.closest('form') as HTMLFormElement)
}

function reducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches, media: query }))
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('GhostTerminal', () => {
  it('types the command, shows the output, then invites the visitor', () => {
    const { container } = show()
    expect(ghost(container).textContent).not.toContain('w')
    expect(screen.getByText(/Your turn/)).toHaveClass('sr-only')

    act(() => void vi.advanceTimersByTime(START_DELAY_MS + 200))
    expect(ghost(container).textContent).toMatch(/\$ wh?$/)

    act(() => void vi.advanceTimersByTime(ghostTimes().end))
    expect(ghost(container).textContent).toMatch(/\$ whoamipip$/)
    expect(screen.getByText(/Your turn/)).not.toHaveClass('sr-only')
  })

  it('does not take the focus', () => {
    show()
    expect(document.body).toHaveFocus()
    act(() => void vi.advanceTimersByTime(ghostTimes().end + 100))
    expect(document.body).toHaveFocus()
  })

  it('hides the typing from screen readers and gives them the result once', () => {
    const { container } = show()
    expect(ghost(container)).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText(/A ghost player typed whoami and the terminal answered pip/)).toHaveClass('sr-only')
    expect(screen.getByRole('textbox', { name: /Your turn. Type ls and press Enter/ })).toBeInTheDocument()
  })

  it('is a still result under reduced motion', () => {
    reducedMotion(true)
    const { container } = show()
    expect(ghost(container).textContent).toMatch(/\$ whoamipip$/)
    expect(screen.getByText(/Your turn/)).not.toHaveClass('sr-only')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('runs ls and offers a link to start', () => {
    show()
    run('ls')
    // The engine prints two spaces between names; the query reads them as one.
    expect(screen.getByText('hello.txt map.txt quests snacks')).toBeInTheDocument()
    expect(screen.getByText(/You just ran your first Linux command/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start the quest' })).toHaveAttribute('href', '/intro')
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  it('nudges gently for anything else, and has no link yet', () => {
    show()
    run('LS')
    expect(screen.getByText(/Try ls in small letters/)).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
    run('pwd')
    expect(screen.getByText(/Not that one just yet/)).toBeInTheDocument()
    expect(screen.queryByText(/Try ls in small letters/)).toBeNull()
  })

  it('finishes the typing as soon as the visitor steps in', () => {
    const { container } = show()
    fireEvent.focus(screen.getByRole('textbox'))
    expect(ghost(container).textContent).toMatch(/\$ whoamipip$/)
  })
})
