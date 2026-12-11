import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import copy from '../../design-reference/redesign-2/copy.md?raw'
import { App } from '../App'
import { FOOTER_LINKS } from '../components/footerData'
import {
  ABOUT_HEADLINE,
  ABOUT_LABEL,
  ABOUT_LEAD,
  BELIEFS,
  INVOLVED,
  MADE,
  READY,
  STORY,
  TEST_COUNT_FLOOR,
  WHY,
} from '../content/about'
import { LEVEL_ORDER, LEVELS } from '../content/levels'
import { numberWord, openWorlds } from '../game/landing'
import { CONTRIBUTING_URL, NEW_ISSUE_URL, REPO_URL } from '../site'

function renderAbout() {
  return render(
    <MemoryRouter initialEntries={['/about']}>
      <App />
    </MemoryRouter>,
  )
}

/** Every sentence of the page that comes from the agreed copy. */
const COPY_TEXT = [
  ABOUT_LABEL,
  ABOUT_HEADLINE,
  ABOUT_LEAD,
  WHY.title,
  ...WHY.paragraphs,
  BELIEFS.title,
  ...BELIEFS.items.flatMap((item) => [item.title, item.text]),
  MADE.title,
  ...MADE.paragraphs,
  STORY.title,
  ...STORY.steps.flatMap((step) => [step.when, step.text]),
  INVOLVED.title,
  INVOLVED.text,
  ...INVOLVED.buttons.map((button) => button.label),
  READY,
]

beforeEach(() => localStorage.clear())

describe('the About page', () => {
  it('uses the agreed wording, word for word', () => {
    const agreed = copy.replaceAll('\r\n', '\n')
    for (const text of COPY_TEXT) {
      // The one checked fact that differs from the copy: the real test count.
      expect(agreed, text).toContain(text.replace(`More than ${TEST_COUNT_FLOOR} automated`, 'More than 1,300 automated'))
    }
  })

  it('shows every part of it', () => {
    renderAbout()
    expect(screen.getByRole('heading', { level: 1, name: ABOUT_HEADLINE })).toBeInTheDocument()
    expect(screen.getByText(ABOUT_LEAD)).toBeInTheDocument()
    for (const title of [WHY.title, BELIEFS.title, MADE.title, STORY.title, INVOLVED.title, READY]) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
    }
    for (const text of [...WHY.paragraphs, ...MADE.paragraphs, INVOLVED.text]) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    for (const item of BELIEFS.items) {
      expect(screen.getByRole('heading', { level: 3, name: item.title })).toBeInTheDocument()
      expect(screen.getByText(item.text)).toBeInTheDocument()
    }
    for (const step of STORY.steps) {
      expect(screen.getByRole('heading', { level: 3, name: step.when })).toBeInTheDocument()
      expect(screen.getByText(step.text)).toBeInTheDocument()
    }
  })

  it('states December facts that match the content: the open worlds and the level count', () => {
    const december = STORY.steps.find((step) => step.when === 'December 2026')!.text
    expect(december.toLowerCase()).toContain(`${numberWord(openWorlds().length)} worlds open`)
    expect(december).toContain(`${LEVELS.length} levels`)
  })

  it('gives a test count rounded down to a hundred', () => {
    expect(TEST_COUNT_FLOOR).toMatch(/^\d,\d00$/)
    expect(MADE.paragraphs.join(' ')).toContain(`More than ${TEST_COUNT_FLOOR} automated tests run on every change.`)
  })

  it('names no one and promises nothing about accounts or price', () => {
    const { container } = renderAbout()
    const main = container.querySelector('main')!.textContent ?? ''
    expect(main).not.toMatch(/Maame/i)
    expect(main).not.toMatch(/made by/i)
    expect(main).not.toMatch(/account|sign in|sign up|hobby|forever/i)
    expect(main).not.toMatch(/[–—]/)
  })

  it('keeps the useful links: the code, the rules, reporting a wrong fact, contributing and the level builder', () => {
    renderAbout()
    const made = within(screen.getByRole('list', { name: 'More about how it is made' }))
    expect(made.getByRole('link', { name: /^Read the code/ })).toHaveAttribute('href', REPO_URL)
    expect(made.getByRole('link', { name: /^The rules the project is built to/ })).toHaveAttribute(
      'href',
      `${REPO_URL}/blob/main/CLAUDE.md`,
    )
    const more = within(screen.getByRole('list', { name: 'More ways to take part' }))
    expect(more.getByRole('link', { name: /^Report a wrong fact/ })).toHaveAttribute(
      'href',
      `${REPO_URL}/issues/new?template=lesson_correction.yml`,
    )
    expect(more.getByRole('link', { name: 'Build a level' })).toHaveAttribute('href', '/builder')
    expect(screen.getByRole('link', { name: 'Suggest an idea' })).toHaveAttribute('href', NEW_ISSUE_URL)
    expect(screen.getByRole('link', { name: 'Contribute on GitHub' })).toHaveAttribute('href', CONTRIBUTING_URL)
  })

  it('ends with Press start, the one yellow button, for a new visitor', () => {
    const { container } = renderAbout()
    expect(screen.getByRole('link', { name: 'Press start' })).toHaveAttribute('href', '/intro')
    expect(container.querySelectorAll('a[class*="primary"], button[class*="primary"]')).toHaveLength(1)
  })

  it('ends with Continue for a returning learner', () => {
    localStorage.setItem(
      'plq.progress',
      JSON.stringify({
        version: 2,
        completed: { [LEVEL_ORDER[0]]: true },
        clearedAt: {},
        introSeen: true,
        secrets: {},
        bonusXp: 0,
        skippedTo: 0,
      }),
    )
    renderAbout()
    expect(screen.queryByRole('link', { name: 'Press start' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Continue level 2' })).toHaveAttribute('href', `/level/${LEVEL_ORDER[1]}`)
  })

  it('has the first page top bar and the shared footer, where it is linked in the About group', () => {
    renderAbout()
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Roadmap' })).toHaveAttribute(
      'href',
      '/roadmap',
    )
    expect(FOOTER_LINKS.find((link) => link.to === '/about')).toMatchObject({ group: 'about', label: 'About' })
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    expect(footer.getByText('© 2026 Pixel Linux Quest')).toBeInTheDocument()
  })
})
