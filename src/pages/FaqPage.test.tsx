import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { FAQ } from '../content/faq'
import { exportSaveCode } from '../game/savedData'
import { NEW_ISSUE_URL, REPO_URL } from '../site'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const main = () => screen.getByRole('main')

describe('FAQ page', () => {
  beforeEach(() => localStorage.clear())

  it('shows every question as a heading with its answer under it', () => {
    renderAt('/faq')
    expect(screen.getByRole('heading', { level: 1, name: 'FAQ' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(FAQ.map((entry) => entry.question))
    for (const entry of FAQ) {
      const section = screen.getByRole('region', { name: entry.question })
      expect(section.querySelectorAll('p, ol').length, entry.question).toBe(entry.answer.length)
    }
    expect(main().textContent).not.toMatch(/\*\*|\]\(/)
  })

  it('gives the steps for moving progress as a numbered list', () => {
    renderAt('/faq')
    const section = screen.getByRole('region', { name: 'How do I move my progress to another device?' })
    const steps = within(within(section).getByRole('list')).getAllByRole('listitem')
    expect(steps).toHaveLength(4)
    expect(steps[0]).toHaveTextContent('Export save code')
    expect(steps[3]).toHaveTextContent('Yes, replace it')
  })

  it('links to pages of the site in the page, and to GitHub in a new tab', () => {
    renderAt('/faq')
    const tryIt = within(main()).getByRole('link', { name: 'Try it on a real computer' })
    expect(tryIt).toHaveAttribute('href', '/try/1')
    expect(tryIt).not.toHaveAttribute('target')

    const outside = within(main())
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('http'))
    expect(outside.map((link) => link.getAttribute('href'))).toEqual([
      REPO_URL,
      `${REPO_URL}#embed-a-mini-terminal`,
      `${REPO_URL}#licences`,
      NEW_ISSUE_URL,
    ])
    for (const link of outside) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveTextContent('(opens GitHub in a new tab)')
    }
  })

  it('has no yellow button', () => {
    renderAt('/faq')
    expect(document.querySelectorAll('main [class*="primary"]')).toHaveLength(0)
  })

  it('is linked from the footer, and not from the map page itself', () => {
    renderAt('/map')
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '/faq')
    expect(within(main()).queryByRole('link', { name: /faq/i })).toBeNull()
  })

  // The answer names these buttons, so they are pressed here in the real settings panel.
  it('names buttons that the settings panel really has, in the order of the steps', () => {
    localStorage.setItem('plq.test', 'kept')
    const code = exportSaveCode()
    renderAt('/faq')
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    expect(screen.getByRole('button', { name: 'Clear my saved data' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Export save code' }))
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toMatch(/^PLQ1\./)
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))

    fireEvent.click(screen.getByRole('button', { name: 'Import save code' }))
    fireEvent.change(screen.getByLabelText('Paste your save code'), { target: { value: code } })
    fireEvent.click(screen.getByRole('button', { name: 'Check code' }))
    expect(screen.getByText(/This code holds 0 cleared levels/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, replace it' }))
    expect(screen.getByText('Save code loaded. Welcome back!')).toBeInTheDocument()
    expect(localStorage.getItem('plq.test')).toBe('kept')
  })
})
