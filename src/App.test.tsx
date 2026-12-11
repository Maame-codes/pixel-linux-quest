import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { App } from './App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App routing', () => {
  it('shows the first page with its headline and start button at /', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Learn Linux the fun way.' })).toBeInTheDocument()
    expect(screen.queryByText('A cool, brief introduction to Linux')).toBeNull()
    expect(screen.getByRole('link', { name: 'Press start' })).toBeInTheDocument()
  })

  it('renders the world map at /map', () => {
    renderAt('/map')
    expect(screen.getByRole('heading', { name: 'Your journey' })).toBeInTheDocument()
  })

  it('resolves a deep-linked level and opens its lesson', () => {
    renderAt('/level/w2-l4-dig-a-folder')
    expect(screen.getByRole('heading', { name: 'The lesson' })).toBeInTheDocument()
    expect(screen.getByText('Level 4')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Dig a Folder' })).toBeInTheDocument()
    expect(screen.getByText(/^The lesson, 1 of \d$/)).toBeInTheDocument()
  })

  it('shows a not-found message for an unknown level', () => {
    renderAt('/level/does-not-exist')
    expect(screen.getByRole('heading', { name: 'Level not found' })).toBeInTheDocument()
  })

  it('shows a pixel 404 page for unknown routes, with links to the map and title screen', () => {
    renderAt('/nope/not/a/page')
    expect(screen.getByRole('heading', { name: 'This folder does not exist' })).toBeInTheDocument()
    expect(screen.getByText(/bash: cd: \/nope\/not\/a\/page: No such file or directory/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the map' })).toHaveAttribute('href', '/map')
    expect(screen.getByRole('link', { name: 'Title screen' })).toHaveAttribute('href', '/')
  })

  it('links to the issue picker from the footer', () => {
    renderAt('/map')
    expect(screen.getByRole('link', { name: /suggest an idea \/ report a bug/i })).toHaveAttribute(
      'href',
      'https://github.com/Maame-codes/pixel-linux-quest/issues/new/choose',
    )
  })
})
