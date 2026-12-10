import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { FOOTER_LINKS } from '../components/footerData'
import { LEVELS } from '../content/levels'
import { embedSnippet, PRIVACY_LINE, WORKSHEET } from '../content/teachers'

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/teachers']}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the For teachers page', () => {
  it('shows the four parts', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'For teachers' })).toBeTruthy()
    for (const name of [
      'Using the site in a lesson',
      'Put a mini terminal in your class page',
      'Moving progress with a save code',
      'A worksheet to print',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
    }
  })

  it('gives the number of levels from the content and quotes the privacy line', () => {
    renderPage()
    const lesson = screen.getByRole('region', { name: 'Using the site in a lesson' })
    expect(within(lesson).getByText(new RegExp(`with ${LEVELS.length} levels in all`))).toBeTruthy()
    expect(within(lesson).getByText(new RegExp(PRIVACY_LINE.replace(/\./g, '\\.')))).toBeTruthy()
    expect(within(lesson).getByText(/no class dashboard and no teacher view/)).toBeTruthy()
  })

  it('copies the iframe snippet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderPage()
    const box = screen.getByLabelText(/Paste this into a page/) as HTMLTextAreaElement
    expect(box.value).toBe(embedSnippet())
    expect(box.readOnly).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Copy the snippet' }))
    expect(writeText).toHaveBeenCalledWith(embedSnippet())
    expect(await screen.findByText('Copied.')).toBeTruthy()
  })

  it('says so when the browser will not copy', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('no')) },
      configurable: true,
    })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Copy the snippet' }))
    expect(await screen.findByText(/Could not copy/)).toBeTruthy()
  })

  it('prints with the one yellow button', () => {
    const print = vi.fn()
    Object.defineProperty(window, 'print', { value: print, configurable: true })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Print the worksheet' }))
    expect(print).toHaveBeenCalledTimes(1)
  })

  it('keeps everything but the worksheet off the paper', () => {
    renderPage()
    const sheet = screen.getByRole('region', { name: 'A worksheet to print' })
    for (const region of screen.getAllByRole('region')) {
      if (region !== sheet && region.id !== 'root') expect(region.closest('.no-print'), region.getAttribute('aria-labelledby') ?? '').toBeTruthy()
    }
    expect(screen.getByRole('heading', { level: 1 }).closest('.no-print')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Print the worksheet' }).closest('.no-print')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to map' }).closest('.no-print')).toBeTruthy()
    // The sheets themselves are not hidden.
    const student = sheet.querySelector('[data-sheet="student"]')
    const key = sheet.querySelector('[data-sheet="key"]')
    expect(student?.closest('.no-print')).toBeNull()
    expect(key?.closest('.no-print')).toBeNull()
  })

  it('has a name and date line, the questions, and the answers only in the key', () => {
    renderPage()
    const sheet = screen.getByRole('region', { name: 'A worksheet to print' })
    const student = sheet.querySelector<HTMLElement>('[data-sheet="student"]')
    const key = sheet.querySelector<HTMLElement>('[data-sheet="key"]')
    if (!student || !key) throw new Error('no sheets')
    expect(student.textContent).toMatch(/Name/)
    expect(student.textContent).toMatch(/Date/)
    for (const q of WORKSHEET.short.questions) {
      expect(within(student).getByText(q.prompt)).toBeTruthy()
      expect(student.textContent).not.toContain(q.answer)
      expect(within(key).getByText(q.answer)).toBeTruthy()
    }
    for (const row of WORKSHEET.families.rows) {
      expect(within(student).queryByText(row.manager)).toBeNull()
      expect(within(key).getByText(row.manager)).toBeTruthy()
    }
  })

  it('is linked from the footer', () => {
    expect(FOOTER_LINKS).toContainEqual({ group: 'takePart', order: 10, label: 'For teachers', to: '/teachers' })
    renderPage()
    expect(screen.getByRole('link', { name: 'For teachers' }).getAttribute('href')).toBe('/teachers')
  })
})
