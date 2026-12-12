import { describe, expect, it } from 'vitest'

import readmeRaw from '../../README.md?raw'
import saveCodeSource from '../components/SaveCodeSettings.tsx?raw'
import settingsControls from '../components/SettingsControls.tsx?raw'
import settingsLink from '../components/SettingsLink.tsx?raw'
import settingsPage from '../pages/SettingsPage.tsx?raw'
import { embedTask } from '../game/embed'
import { SITE_URL } from '../site'
import { findGlossaryEntry } from './glossary'
import { getLevel, LEVELS } from './levels'
import { PRACTICE_TASKS } from './practice'
import { getSkipTest } from './skipTests'
import {
  bootKey,
  bootPrinted,
  embedFacts,
  embedSnippet,
  EMBED_COMMANDS,
  EMBED_EXAMPLE_TASKS,
  lessonFacts,
  levelKinds,
  LICENCE_NOTE,
  matchKey,
  matchMeanings,
  PRIVACY_LINE,
  releasedWorlds,
  SAVE_CODE_BUTTONS,
  SAVE_CODE_NOTES,
  SAVE_CODE_STEPS,
  WORKSHEET,
  WORKSHEET_CREDIT,
  WORKSHEET_WORLD,
} from './teachers'

const readme = readmeRaw.replace(/\r\n/g, '\n')

/** A level's lesson pages and recap as plain text: no bold marks, no backticks. */
function lessonText(levelId: string): string {
  const level = getLevel(levelId)
  if (!level) throw new Error(`no level ${levelId}`)
  return [...level.lessonPages, ...level.recap].join('\n').replace(/\*\*|`/g, '')
}

const fact = (id: string) => lessonFacts().find((f) => f.id === id)?.body ?? ''

// The settings: the page, its controls and the gear link in the header.
const settingsSource = [settingsPage, settingsControls, settingsLink].join('\n').replace(/\s+/g, ' ')

describe('for teachers: the facts', () => {
  it('counts the open worlds and levels from the content', () => {
    const worlds = releasedWorlds()
    expect(worlds.length).toBeGreaterThan(0)
    for (const w of worlds) {
      expect(w.levels).toBe(LEVELS.filter((l) => l.world === w.world).length)
      expect(w.levels).toBeGreaterThan(0)
    }
    expect(worlds.reduce((sum, w) => sum + w.levels, 0)).toBe(LEVELS.length)
    expect(fact('content')).toContain(`${worlds.length} worlds are open, with ${LEVELS.length} levels in all`)
    // How many levels are made of tasks, and what the others end with, counted too.
    const inTasks = LEVELS.filter((l) => l.tasks !== undefined).length
    expect(fact('content')).toContain(`${inTasks} levels are made of tasks in the terminal`)
    expect(levelKinds()).toBe(fact('content').slice(fact('content').indexOf('. ') + 2))
    const others = LEVELS.filter((l) => l.tasks === undefined)
    expect(fact('content').includes('a quiz')).toBe(others.some((l) => l.test.kind === 'quiz'))
    expect(fact('content').includes('spot the mistake')).toBe(others.some((l) => l.test.kind === 'spot'))
  })

  it('describes the skip ahead tests with their real sizes', () => {
    const two = getSkipTest(2)
    const three = getSkipTest(3)
    if (!two || !three) throw new Error('the skip tests are gone: the page must change')
    expect(two.tasks).toHaveLength(0)
    expect(fact('order')).toContain(`World 2 (${two.questions.length} quiz questions)`)
    expect(fact('order')).toContain(
      `World 3 (${three.questions.length} quiz questions and ${three.tasks.length} terminal tasks)`,
    )
    expect(fact('order')).toContain('At most 1 item may be missed')
  })

  it('quotes the privacy line word for word', () => {
    expect(readme).toContain(PRIVACY_LINE)
    expect(fact('counted')).toContain(`"${PRIVACY_LINE}"`)
  })

  it('names settings the settings page has', () => {
    for (const name of ['Text size', 'Reduce motion', 'Extra large']) expect(settingsSource).toContain(name)
    expect(fact('display')).toContain('**Text size** (Normal, Large or Extra large)')
  })

  it('says plainly that there is no dashboard and no teacher view', () => {
    expect(fact('none')).toMatch(/no class dashboard and no teacher view/)
  })

  it('gives no time estimates and makes no age or curriculum claims', () => {
    const words = [
      ...lessonFacts().flatMap((f) => [f.title, f.body]),
      ...embedFacts(),
      ...SAVE_CODE_STEPS.flatMap((s) => [s.title, ...s.steps]),
      ...SAVE_CODE_NOTES,
      LICENCE_NOTE,
      JSON.stringify(WORKSHEET),
    ].join(' ')
    expect(words).not.toMatch(/\b(minutes?|hours?|weeks?)\b/i)
    expect(words).not.toMatch(/\b(curriculum|key stage|grade|years? old|aged?)\b/i)
  })
})

describe('for teachers: the embed', () => {
  it('gives the same iframe snippet as the README, built from SITE_URL', () => {
    expect(embedSnippet()).toContain(`src="${SITE_URL}/embed"`)
    expect(readme).toContain(embedSnippet())
  })

  it('lists commands and task ids that the embed really knows', () => {
    expect(EMBED_COMMANDS.length).toBeGreaterThan(3)
    for (const command of EMBED_COMMANDS) expect(embedTask(`?command=${command}`).command).toBe(command)
    expect(EMBED_EXAMPLE_TASKS).toHaveLength(3)
    for (const id of EMBED_EXAMPLE_TASKS) expect(embedTask(`?task=${id}`).id).toBe(id)
  })

  it('is right that an id is the command and a number', () => {
    for (const task of PRACTICE_TASKS) expect(task.id).toMatch(new RegExp(`^${task.command}-\\d+$`))
  })
})

describe('for teachers: save codes', () => {
  it('uses the button names of the settings page', () => {
    const { settings, loaded, ...inSaveCode } = SAVE_CODE_BUTTONS
    expect(settingsSource).toContain(`aria-label="${settings}"`)
    expect(saveCodeSource).toContain(loaded)
    for (const name of Object.values(inSaveCode)) expect(saveCodeSource, name).toContain(name)
  })

  it('says the licence only as the README does', () => {
    expect(readme).toContain('CC BY-NC 4.0')
    expect(readme).toContain(`("Pixel Linux Quest", ${SITE_URL})`)
    expect(readme).toContain('not sell it or use it commercially')
    expect(LICENCE_NOTE).toContain(`("Pixel Linux Quest", ${SITE_URL})`)
    expect(WORKSHEET_CREDIT.startsWith('Pixel Linux Quest, ')).toBe(true)
    expect(`${LICENCE_NOTE} ${WORKSHEET_CREDIT}`).not.toMatch(/ by /)
    expect(WORKSHEET_CREDIT).toContain(SITE_URL)
  })
})

describe('for teachers: the World 1 worksheet', () => {
  const sources = [
    ...WORKSHEET.short.questions.map((q) => q.source),
    ...WORKSHEET.match.pairs.map((p) => p.source),
    WORKSHEET.families.source,
    WORKSHEET.boot.source,
  ]

  it('is built only on World 1 levels', () => {
    for (const id of sources) expect(getLevel(id)?.world, id).toBe(WORKSHEET_WORLD)
    // Every World 1 level is used.
    const world1 = LEVELS.filter((l) => l.world === WORKSHEET_WORLD).map((l) => l.id)
    expect([...new Set(sources)].sort()).toEqual(world1.sort())
  })

  it('has short answers that the lessons teach', () => {
    for (const q of WORKSHEET.short.questions) {
      const text = lessonText(q.source).toLowerCase()
      expect(q.evidence.length, q.prompt).toBeGreaterThan(0)
      for (const words of q.evidence) expect(text, `${q.prompt}: ${words}`).toContain(words.toLowerCase())
      expect(q.lines).toBeGreaterThan(0)
      expect(q.answer.length).toBeGreaterThan(0)
    }
  })

  it('matches glossary words that the lessons use in bold', () => {
    for (const pair of WORKSHEET.match.pairs) {
      expect(findGlossaryEntry(pair.term), pair.term).toBeTruthy()
      const pages = getLevel(pair.source)?.lessonPages.join('\n') ?? ''
      expect(pages, pair.term).toContain(`**${pair.term}**`)
    }
  })

  it('prints the meanings mixed up, and the key points at the right one', () => {
    const { pairs, meaningOrder } = WORKSHEET.match
    expect([...meaningOrder].sort()).toEqual(pairs.map((_, i) => i))
    expect(meaningOrder.some((pairIndex, i) => pairIndex === i)).toBe(false)
    const printed = matchMeanings()
    for (const { term, letter } of matchKey()) {
      const pair = pairs.find((p) => p.term === term)
      expect(printed.find((m) => m.letter === letter)?.meaning).toBe(pair?.meaning)
    }
    expect(new Set(matchKey().map((k) => k.letter)).size).toBe(pairs.length)
  })

  it('has the families, package managers and distros of the lesson', () => {
    const level = getLevel(WORKSHEET.families.source)
    const pages = level?.lessonPages.join('\n') ?? ''
    for (const row of WORKSHEET.families.rows) {
      const line = pages.split('\n').find((l) => l.includes(`**${row.family}**`))
      expect(line, row.family).toBeTruthy()
      expect(line, row.family).toContain(`uses \`${row.manager}\``)
      for (const distro of row.distros) expect(line, distro).toContain(distro)
    }
  })

  it('has the boot order of the lesson', () => {
    const { order, printed } = WORKSHEET.boot
    const recap = getLevel(WORKSHEET.boot.source)?.recap.join(' ') ?? ''
    expect(recap).toContain(`${order.join(', ')}.`)
    expect([...printed].sort()).toEqual(order.map((_, i) => i))
    expect(bootPrinted()).not.toEqual(order)
    const sorted = [...bootKey()].sort((a, b) => a.number - b.number)
    expect(sorted.map((s) => s.step)).toEqual(order)
  })
})
