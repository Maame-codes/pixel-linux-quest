import { describe, expect, it } from 'vitest'

import bugTemplate from '../../.github/ISSUE_TEMPLATE/bug_report.yml?raw'
import lessonTemplate from '../../.github/ISSUE_TEMPLATE/lesson_correction.yml?raw'
import readme from '../../README.md?raw'
import pageSource from '../components/SiteFooter.tsx?raw'
import saveCodeSource from '../components/SaveCodeSettings.tsx?raw'
import settingsControls from '../components/SettingsControls.tsx?raw'
import settingsLink from '../components/SettingsLink.tsx?raw'
import settingsPage from '../pages/SettingsPage.tsx?raw'
import { faqParts, faqPlainText, type FaqPart } from '../game/faqText'
import { makeSaveCode } from '../game/saveCode'
import { routeOf } from '../pageViews'
import { NEW_ISSUE_URL, REPO_URL, SITE_URL } from '../site'
import { FAQ, PRIVACY_LINE } from './faq'

// The settings: the page, its controls, the save code part and the gear link in the header.
const settingsSource = [settingsPage, settingsControls, saveCodeSource, settingsLink].join('\n').replace(/\s+/g, ' ')

/** Every line of text in the answers: paragraphs and steps. */
const lines = (id?: string): string[] =>
  FAQ.filter((entry) => !id || entry.id === id).flatMap((entry) =>
    entry.answer.flatMap((block) => (typeof block === 'string' ? [block] : block.steps)),
  )

const parts = (id?: string): FaqPart[] => lines(id).flatMap(faqParts)
const plain = (id?: string): string => lines(id).map(faqPlainText).join(' ')
const oneLine = (text: string): string => text.replace(/\s+/g, ' ')

/** The README's headings as GitHub turns them into anchors. */
const readmeAnchors = [...readme.matchAll(/^##+ (.+)$/gm)].map(([, heading]) =>
  heading.trim().toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-'),
)

describe('the FAQ data', () => {
  it('asks the six questions, in order, each with an answer', () => {
    expect(FAQ.map((entry) => entry.question)).toEqual([
      'Is it free?',
      'Do I need Linux installed?',
      'Where is my progress kept?',
      'How do I move my progress to another device?',
      'Can I use it in class?',
      'How do I report a mistake?',
    ])
    for (const entry of FAQ) {
      expect(entry.id, entry.question).toMatch(/^[a-z]+$/)
      expect(entry.answer.length, entry.question).toBeGreaterThan(0)
    }
    expect(new Set(FAQ.map((entry) => entry.id)).size).toBe(FAQ.length)
  })

  it('leaves no markup behind and has no dashes', () => {
    expect(plain()).not.toMatch(/\*\*|\]\(|[–—]/)
  })

  it('says nothing about prices, plans or the future', () => {
    expect(plain()).not.toMatch(/price|\bpay|\bcost|subscri|premium|donat|soon|later|coming|always|forever|will be|log ?in/i)
  })

  it('links only to real pages of the site, and outside only to the repository', () => {
    const links = parts().filter((part) => part.kind === 'page' || part.kind === 'outside')
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      if (link.kind === 'page') expect(routeOf(link.to), link.to).not.toBe('/[not-found]')
      if (link.kind === 'outside') expect(link.href.startsWith(REPO_URL), link.href).toBe(true)
    }
  })
})

describe('the FAQ answers match the site', () => {
  it('names the buttons as the settings page labels them', () => {
    const inSettings = ['Clear my saved data']
    const inSaveCodes = ['Export save code', 'Copy', 'Import save code', 'Check code', 'Yes, replace it']
    for (const name of inSettings) expect(settingsSource, name).toMatch(new RegExp(`>\\s*${name}\\s*<`))
    for (const name of inSaveCodes) expect(saveCodeSource, name).toMatch(new RegExp(`>\\s*${name}\\s*<`))
    expect(settingsSource).toContain('aria-label="Settings"')

    const bold = (id: string) => parts(id).flatMap((part) => (part.kind === 'strong' ? [part.text] : []))
    expect(bold('progress')).toEqual(inSettings)
    expect(bold('move')).toEqual(inSaveCodes)
  })

  it('lists what Clear my saved data deletes in the words of its confirm step', () => {
    const list =
      "your progress, XP, badges, high scores, settings, weak spots, review dates, Pip's outfit, certificate name and daily streak from this browser"
    expect(settingsSource).toContain(list)
    expect(plain('progress')).toContain(list)
  })

  it('quotes the privacy line word for word', () => {
    expect(plain('progress')).toContain(`"${PRIVACY_LINE}"`)
    expect(readme).toContain(PRIVACY_LINE)
    expect(settingsSource).toContain(PRIVACY_LINE)
    expect(oneLine(pageSource)).toContain(PRIVACY_LINE)
  })

  it('describes a save code as it is made', () => {
    expect(makeSaveCode({ 'plq.progress': '{}' })).toMatch(/^PLQ1\./)
    expect(plain('move')).toContain('starting with PLQ1')
    // The confirm step says how many cleared levels the code holds, and that it cannot be undone.
    expect(oneLine(saveCodeSource)).toContain('This code holds {stage.levels} cleared')
    expect(oneLine(saveCodeSource)).toContain('It cannot be undone.')
  })

  it('points at README sections that exist, and repeats its licence terms', () => {
    const anchors = parts('class').flatMap((part) =>
      part.kind === 'outside' && part.href.includes('#') ? [part.href.split('#')[1]] : [],
    )
    expect(anchors).toEqual(['embed-a-mini-terminal', 'licences'])
    for (const anchor of anchors) expect(readmeAnchors, anchor).toContain(anchor)

    const terms = `with credit ("Pixel Linux Quest", ${SITE_URL}), but not sell`
    expect(readme).toContain(terms)
    expect(plain('class')).toContain(terms)
    expect(readme).toMatch(/\| The code \| MIT \|/)
    expect(readme).toMatch(/quizzes, the intro story, Pip's tips and the pixel art \| CC BY-NC 4\.0 \|/)
    expect(readme).toContain("The embed saves nothing in the reader's browser")
  })

  it('names the issue forms as GitHub shows them, behind the new issue link', () => {
    expect(parts('mistake')).toContainEqual({ kind: 'outside', text: 'report a mistake', href: NEW_ISSUE_URL })
    expect(lessonTemplate).toMatch(/^name: Lesson correction$/m)
    expect(bugTemplate).toMatch(/^name: Bug report$/m)
    expect(parts('mistake').flatMap((part) => (part.kind === 'strong' ? [part.text] : []))).toEqual([
      'Lesson correction',
      'Bug report',
    ])
    for (const label of ['Where is it?', 'What does it say now?', 'What should it say?', 'How do you know?']) {
      expect(lessonTemplate, label).toContain(`label: ${label}`)
    }
    expect(plain('mistake')).toContain('"Suggest an idea / Report a bug"')
  })
})
