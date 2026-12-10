import { fireEvent, render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { SITE_URL } from '../site'

// The embed is found from the real address (isEmbedded), so these tests move
// the test browser to /embed instead of using a MemoryRouter.
function openEmbed(search = '') {
  window.history.pushState({}, '', `/embed${search}`)
  return render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
}

function type(line: string) {
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: line } })
  fireEvent.keyDown(input, { key: 'Enter' })
}

describe('the embed page', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    window.history.pushState({}, '', '/')
  })

  it('shows one task, a terminal and the link to the site, without the site chrome', () => {
    openEmbed()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Try a Linux command' })).toBeInTheDocument()
    expect(screen.getByText('List what is in the snacks folder, without going into it')).toBeInTheDocument()
    expect(screen.getByLabelText('pip@island:~$')).toBeInTheDocument()

    const link = screen.getByRole('link', { name: /Learn more at Pixel Linux Quest/ })
    expect(link).toHaveAttribute('href', `${SITE_URL}/`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    // No header, menu, footer or settings: the link above is the only one.
    expect(screen.queryByRole('banner')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('takes the task from the address', () => {
    openEmbed('?task=mkdir-1')
    expect(screen.queryByText('List what is in the snacks folder, without going into it')).toBeNull()
    expect(screen.getByText(/^Hint:/)).toBeInTheDocument()
  })

  it('shows Solved! and gives another task for the same command', () => {
    openEmbed('?command=pwd')
    expect(screen.queryByText('Solved!')).toBeNull()
    type('pwd')
    expect(screen.getByText('Solved!')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try another' }))
    expect(screen.queryByText('Solved!')).toBeNull()
    expect(screen.getByText(/^Hint:/)).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveFocus()
  })

  it('does not take the focus when it loads', () => {
    openEmbed()
    expect(screen.getByRole('textbox')).not.toHaveFocus()
  })

  it('only runs the commands the task unlocks', () => {
    openEmbed('?command=ls')
    type('rm fish.txt')
    expect(screen.queryByText('Solved!')).toBeNull()
    type('cat fish.txt')
    expect(screen.getByText('><> salmon')).toBeInTheDocument()
  })

  it('explains a mistake without saving it', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    openEmbed('?command=ls')
    type('ls nothing-here')
    expect(screen.getByText(/No such file or directory/)).toBeInTheDocument()
    expect(screen.queryByText(/^Hint:/)).toBeNull()
    expect(setItem).not.toHaveBeenCalled()
  })

  it('writes nothing to localStorage, from loading to solving and trying another', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem')
    openEmbed('?command=pwd')
    type('pwdd')
    type('pwd')
    fireEvent.click(screen.getByRole('button', { name: 'Try another' }))
    type('ls')
    expect(setItem).not.toHaveBeenCalled()
    expect(removeItem).not.toHaveBeenCalled()
    expect(localStorage.length).toBe(0)
  })

  it('leaves saved progress alone', () => {
    const saved = JSON.stringify({ version: 1, completed: { 'w1-l1-what-is-linux': true }, introSeen: true, secrets: {}, bonusXp: 0 })
    localStorage.setItem('plq.progress', saved)
    openEmbed('?command=pwd')
    type('pwd')
    // Not even upgraded to the newer save format.
    expect(localStorage.getItem('plq.progress')).toBe(saved)
    expect(localStorage.length).toBe(1)
  })

  it('works when the browser blocks storage', () => {
    const blocked = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    openEmbed('?command=pwd')
    type('pwd')
    expect(screen.getByText('Solved!')).toBeInTheDocument()
  })
})
