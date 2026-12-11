import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'

let go: ReturnType<typeof useNavigate>

function Grab() {
  go = useNavigate()
  return null
}

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Grab />
      <App />
    </MemoryRouter>,
  )
}

const page = () => document.scrollingElement ?? document.documentElement

/** Scroll the window as a visitor would: the place and the scroll event. */
function scrollWindowTo(y: number) {
  page().scrollTop = y
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  fireEvent.scroll(window)
}

beforeEach(() => {
  localStorage.clear()
  page().scrollTop = 0
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
})

describe('changing page', () => {
  it('opens the new page at the top and gives its main heading the focus', () => {
    renderApp('/')
    scrollWindowTo(1900)
    fireEvent.click(screen.getByRole('link', { name: 'FAQ' }))
    const heading = screen.getByRole('heading', { level: 1 })
    expect(page().scrollTop).toBe(0)
    expect(heading).toHaveFocus()
    expect(heading).toHaveAttribute('tabindex', '-1')
  })

  it('does not move the focus on the first page of a visit', () => {
    renderApp('/faq')
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus()
  })

  it('puts the visitor back where they were with Back', () => {
    renderApp('/')
    scrollWindowTo(1900)
    fireEvent.click(screen.getByRole('link', { name: 'FAQ' }))
    expect(page().scrollTop).toBe(0)
    act(() => go(-1))
    expect(screen.getByRole('heading', { level: 1, name: 'Learn Linux the fun way.' })).toBeInTheDocument()
    expect(page().scrollTop).toBe(1900)
  })

  it('goes to the section of a #section link and gives it the focus', () => {
    renderApp('/about')
    fireEvent.click(screen.getByRole('link', { name: 'Worlds' }))
    expect(document.getElementById('worlds')).toHaveFocus()
  })
})
