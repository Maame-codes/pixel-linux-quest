import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  document.title = 'Pixel Linux Quest'
})

describe('tab titles', () => {
  it('gives the page its own title when it opens', () => {
    renderAt('/faq')
    expect(document.title).toBe('FAQ | Pixel Linux Quest')
  })

  it('keeps the site name alone on the first page', () => {
    renderAt('/')
    expect(document.title).toBe('Pixel Linux Quest')
  })

  it('names a level by its title', () => {
    renderAt('/level/w2-l4-dig-a-folder')
    expect(document.title).toBe('Dig a Folder | Pixel Linux Quest')
  })

  it('changes with the page', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('contentinfo').querySelector('a[href="/faq"]')!)
    expect(document.title).toBe('FAQ | Pixel Linux Quest')
    fireEvent.click(screen.getByRole('contentinfo').querySelector('a[href="/privacy"]')!)
    expect(document.title).toBe('Privacy | Pixel Linux Quest')
  })

  it('says so when the address is not a page', () => {
    renderAt('/no-such-page')
    expect(document.title).toBe('This folder does not exist | Pixel Linux Quest')
  })
})
