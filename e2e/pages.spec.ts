import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { LEVELS } from '../src/content/levels'
import type { Level, Objective } from '../src/content/types'

/** A save with every level cleared, so pages show their "played" state too. */
const FULL_SAVE: Record<string, string> = {
  'plq.progress': JSON.stringify({
    version: 1,
    completed: Object.fromEntries(LEVELS.map((level) => [level.id, true])),
    introSeen: true,
    secrets: { 'chaos-penguin': true },
    bonusXp: 10,
  }),
  // Enough mistakes for the "Practice your weak spots" card and a practice round.
  'plq.weakSpots': JSON.stringify({ version: 1, counts: { ls: 3, cd: 2, mkdir: 2 } }),
}

/** The same save, with two commands whose spaced review is due. */
const REVIEW_SAVE: Record<string, string> = {
  ...FULL_SAVE,
  'plq.review': JSON.stringify({
    version: 1,
    commands: { ls: { stage: 0, from: '2026-01-01T00:00:00.000Z' }, cd: { stage: 1, from: '2026-01-01T00:00:00.000Z' } },
  }),
}

/** The largest text size and reduced motion, as the settings panel saves them. */
const LARGEST_TEXT: Record<string, string> = {
  'plq.settings': JSON.stringify({ textSize: 'xlarge', reduceMotion: true }),
}

type PageCheck = {
  name: string
  path: string
  /** Saved data put in localStorage before the page loads. */
  save?: Record<string, string>
  /** Text that proves the right page came up. */
  shows: RegExp
  /** Steps to reach the state to check, after the page has loaded. */
  open?: (page: Page) => Promise<void>
}

const FINISH_LESSON = /^(Start quest|Take the quiz|Spot the mistake|Start practice)$/
const LESSON_BUTTONS = /Next|Start quest|Take the quiz|Spot the mistake|Start practice/

/** A lesson-then-quest level whose quest asks a "predict, then run" question. */
const PREDICT_LEVEL = LEVELS.find(
  (level) => !level.tasks && level.test.kind === 'challenge' && !level.test.boss && level.test.objectives.some((step) => step.predict),
)!

/** Click NEXT through the lesson pages and leave the lesson: the knowledge break, or the test. */
async function leaveLesson(page: Page): Promise<void> {
  const finish = page.getByRole('button', { name: FINISH_LESSON })
  const next = page.getByRole('button', { name: 'Next', exact: true })
  for (let i = 0; i < 12 && !(await finish.isVisible()); i++) await next.click()
  await finish.click()
  await expect(finish).toBeHidden()
}

/** Click NEXT through the lesson pages, then start the quest or quiz. */
async function startTest(page: Page): Promise<void> {
  await leaveLesson(page)
  // A level with a knowledge break shows the comic first: go on past it.
  const afterBreak = page.getByRole('button', { name: 'Back to the lesson' })
  if (await afterBreak.isVisible()) await afterBreak.click()
  await expect(afterBreak).toBeHidden()
}

/** Do steps of a task's terminal with the content's own answers: type a command, or pick the right option. */
async function playSteps(page: Page, steps: Objective[]): Promise<void> {
  for (const step of steps) {
    if (!step.ask) {
      await page.getByRole('textbox').fill(step.answer)
      await page.getByRole('textbox').press('Enter')
      continue
    }
    const card = page.getByTestId('ask-card')
    await expect(card).toContainText(step.ask.question)
    await card.getByRole('radio').nth(step.ask.correct).click()
    await card.getByRole('button', { name: 'Check answer' }).click()
  }
  // A command can add rows to the folder map, which pop in over a third of a
  // second. Let every animation that ends finish, so the page is checked as
  // the learner sees it, not half way through a fade.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  )
}

/** The steps before the first question of a terminal: after them, the question card is on screen. */
function upToFirstQuestion(steps: Objective[]): Objective[] {
  return steps.slice(0, steps.findIndex((step) => step.ask))
}

/** A level made of tasks, played up to its knowledge break. */
function breakInTheMiddle(level: Level): PageCheck {
  return {
    name: `${level.id}, the knowledge break in the middle`,
    path: `/level/${level.id}`,
    shows: LESSON_BUTTONS,
    open: async (page) => {
      for (const task of level.tasks!.slice(0, level.breakAfterTask ?? 0)) {
        await startTest(page)
        await playSteps(page, task.practice.objectives)
        await page.getByRole('button', { name: 'Next', exact: true }).click()
      }
      await expect(page.getByRole('heading', { name: 'Knowledge point' })).toBeVisible()
    },
  }
}

/** The knowledge break of a level: the comic, with every picture loaded. */
async function openBreak(page: Page): Promise<void> {
  await leaveLesson(page)
  await expect(page.getByRole('heading', { name: 'Knowledge point' })).toBeVisible()
  for (const img of await page.getByRole('img').all()) {
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(528)
  }
}

const PAGES: PageCheck[] = [
  { name: 'title screen', path: '/', shows: /Press start/ },
  { name: 'first page, returning learner', path: '/', save: FULL_SAVE, shows: /Continue to the map/ },
  { name: 'intro story', path: '/intro', shows: /1969/ },
  { name: 'world map, first visit', path: '/map', shows: /Penguin Island/i },
  { name: 'world map, everything cleared', path: '/map', save: FULL_SAVE, shows: /weak spots/i },
  {
    name: 'world map, a locked world selected',
    path: '/map',
    shows: /Penguin Island/i,
    open: async (page) => {
      await page.getByRole('button', { name: /File Forest/ }).click()
      await expect(page.getByRole('link', { name: 'Skip ahead to File Forest' })).toBeVisible()
    },
  },
  ...(['Practice', 'Tools'] as const).map((menu) => ({
    name: `top menu, ${menu} open`,
    path: '/map',
    shows: /Penguin Island/i,
    open: async (page: Page) => {
      // On a phone the links sit behind the Menu button.
      const fold = page.getByRole('button', { name: 'Menu', exact: true })
      if (await fold.isVisible()) await fold.click()
      await page.getByRole('button', { name: new RegExp(`^${menu}`) }).click()
      await expect(page.getByRole('list', { name: menu })).toBeVisible()
    },
  })),
  {
    name: 'settings, export save code',
    path: '/map',
    save: FULL_SAVE,
    shows: /Penguin Island/i,
    open: async (page) => {
      await page.getByRole('link', { name: 'Settings' }).click()
      await page.getByRole('button', { name: 'Export save code' }).click()
    },
  },
  {
    name: 'settings, import save code refused',
    path: '/map',
    shows: /Penguin Island/i,
    open: async (page) => {
      await page.getByRole('link', { name: 'Settings' }).click()
      await page.getByRole('button', { name: 'Import save code' }).click()
      await page.getByLabel('Paste your save code').fill('not a save code')
      await page.getByRole('button', { name: 'Check code' }).click()
      await expect(page.getByRole('alert')).toBeVisible()
    },
  },
  {
    name: 'settings, text size and reduce motion',
    path: '/map',
    shows: /Penguin Island/i,
    open: async (page) => {
      await page.getByRole('link', { name: 'Settings' }).click()
      await page.getByRole('button', { name: 'Extra large' }).click()
      await page.getByRole('switch', { name: /Reduce motion/ }).click()
      await expect(page.locator('html')).toHaveAttribute('data-text-size', 'xlarge')
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
    },
  },
  // The largest text size, with motion reduced: layouts must still fit a phone.
  { name: 'extra large text, title screen', path: '/', save: LARGEST_TEXT, shows: /Press start/ },
  { name: 'extra large text, intro story', path: '/intro', save: LARGEST_TEXT, shows: /1969/ },
  { name: "what's new", path: '/whats-new', shows: /What's new/ },
  { name: "extra large text, what's new", path: '/whats-new', save: LARGEST_TEXT, shows: /What's new/ },
  { name: 'extra large text, world map', path: '/map', save: { ...FULL_SAVE, ...LARGEST_TEXT }, shows: /weak spots/i },
  { name: 'extra large text, sandbox', path: '/sandbox', save: LARGEST_TEXT, shows: /pip@/ },
  {
    name: 'top menu, search open with results',
    path: '/map',
    shows: /Penguin Island/i,
    open: async (page) => {
      // On a phone the search box sits behind the Menu button.
      const fold = page.getByRole('button', { name: 'Menu', exact: true })
      if (await fold.isVisible()) await fold.click()
      await page.getByRole('combobox', { name: 'Search' }).fill('file')
      await expect(page.getByRole('listbox', { name: 'Search results' }).getByRole('option').first()).toBeVisible()
    },
  },
  { name: 'extra large text, a lesson', path: '/level/w3-l1-copy-and-move', save: LARGEST_TEXT, shows: /Copy and Move/i },
  {
    name: 'extra large text, a challenge level',
    path: '/level/w3-l1-copy-and-move',
    save: LARGEST_TEXT,
    shows: /Copy and Move/i,
    open: startTest,
  },
  {
    name: 'extra large text, the first level',
    path: `/level/${LEVELS[0].id}`,
    save: LARGEST_TEXT,
    shows: new RegExp(LEVELS[0].title, 'i'),
    open: startTest,
  },
  { name: 'sandbox', path: '/sandbox', shows: /pip@/ },
  { name: 'about', path: '/about', shows: /Why it was created/ },
  { name: 'try it for real, World 1', path: '/try/1', shows: /Safe commands from Penguin Island/ },
  { name: 'try it for real, World 3', path: '/try/3', shows: /Safe commands from File Forest/ },
  { name: 'FAQ', path: '/faq', shows: /Where is my progress kept\?/ },
  { name: 'settings', path: '/settings', shows: /Reading and motion/ },
  { name: 'extra large text, settings', path: '/settings', save: LARGEST_TEXT, shows: /Reading and motion/ },
  {
    name: 'settings, asking before clearing',
    path: '/settings',
    shows: /Your progress/,
    open: async (page) => {
      await page.getByRole('button', { name: 'Clear my saved data' }).click()
      await expect(page.getByRole('button', { name: 'Yes, delete it' })).toBeFocused()
    },
  },
  { name: 'extra large text, FAQ', path: '/faq', save: LARGEST_TEXT, shows: /Where is my progress kept\?/ },
  { name: 'try it for real, no such world', path: '/try/9', shows: /no page for that world yet/ },
  { name: 'skip ahead, before the test', path: '/skip/3', shows: /Skip ahead to World 3/ },
  { name: 'syllabus', path: '/syllabus', shows: /How the time is estimated/ },
  { name: 'extra large text, syllabus', path: '/syllabus', save: LARGEST_TEXT, shows: /How the time is estimated/ },
  {
    name: 'skip ahead, a question',
    path: '/skip/2',
    shows: /Skip ahead to World 2/,
    open: async (page) => {
      await page.getByRole('button', { name: 'Start the test' }).click()
      await page.getByRole('radio').first().click()
    },
  },
  {
    name: 'skip ahead, a terminal task and the result',
    path: '/skip/3',
    shows: /Skip ahead to World 3/,
    open: async (page) => {
      await page.getByRole('button', { name: 'Start the test' }).click()
      for (let i = 0; i < 4; i++) {
        await page.getByRole('radio').first().click()
        await page.getByRole('button', { name: 'Next', exact: true }).click()
      }
      await expect(page.getByText('Terminal task 5 of 9')).toBeVisible()
    },
  },
  {
    name: 'skip ahead, not passed',
    path: '/skip/2',
    shows: /Skip ahead to World 2/,
    open: async (page) => {
      await page.getByRole('button', { name: 'Start the test' }).click()
      for (let i = 0; i < 6; i++) {
        await page.getByRole('radio').first().click()
        await page.getByRole('button', { name: /^(Next|See result)$/ }).click()
      }
      await expect(page.getByText('Topics to review')).toBeVisible()
    },
  },
  { name: 'badges, first visit', path: '/badges', shows: /\?\?\?/ },
  { name: 'badges, everything earned', path: '/badges', save: FULL_SAVE, shows: /Chaos Penguin/i },
  { name: 'cheat sheet, World 3', path: '/cheatsheet/3', shows: /Removes the directory old-stuff/ },
  { name: 'cheat sheet, World 1 (one command)', path: '/cheatsheet/1', shows: /uname/ },
  { name: 'cheat sheet, no such world', path: '/cheatsheet/9', shows: /No cheat sheet for that world yet/ },
  {
    name: 'badges, Pip wearing a hat',
    path: '/badges',
    save: { ...FULL_SAVE, 'plq.wardrobe': JSON.stringify({ version: 1, wearing: 'bobble-hat' }) },
    shows: /Pip in the bobble hat/,
  },
  {
    name: 'badges, supporter hat unlocked and worn',
    path: '/badges',
    save: {
      'plq.supporter': JSON.stringify({ version: 1, unlocked: true }),
      'plq.wardrobe': JSON.stringify({ version: 1, wearing: 'supporter-hat' }),
    },
    shows: /Pip in the supporter hat/,
  },
  { name: 'certificate, not earned yet', path: '/certificate', shows: /Finish every world/i },
  { name: 'privacy', path: '/privacy', shows: /What is saved in your browser/ },
  { name: 'terms', path: '/terms', shows: /Offered as it is/ },
  {
    name: 'certificate, earned',
    path: '/certificate',
    save: { ...FULL_SAVE, 'plq.certificate': JSON.stringify({ version: 1, name: 'Ada Lovelace' }) },
    shows: /Add to LinkedIn/,
  },
  { name: 'world card, world not cleared', path: '/card/3', shows: /Clear every level/ },
  { name: 'for teachers', path: '/teachers', shows: /Print the worksheet/ },
  { name: 'for teachers, largest text', path: '/teachers', save: LARGEST_TEXT, shows: /Print the worksheet/ },
  { name: 'world card', path: '/card/3', save: FULL_SAVE, shows: /Save image/ },
  { name: 'break room', path: '/break', shows: /Packet Snake/i },
  { name: 'embed, the default task', path: '/embed', shows: /Learn more at Pixel Linux Quest/ },
  {
    name: 'embed, solved',
    path: '/embed?command=pwd',
    shows: /Learn more at Pixel Linux Quest/,
    open: async (page) => {
      await page.getByRole('textbox').fill('pwd')
      await page.getByRole('textbox').press('Enter')
      await expect(page.getByText('Solved!')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Try another' })).toBeVisible()
    },
  },
  { name: 'practice, nothing to practise', path: '/practice', shows: /./ },
  { name: 'practice round', path: '/practice', save: FULL_SAVE, shows: /pip@/ },
  { name: 'world map, review due', path: '/map', save: REVIEW_SAVE, shows: /Review due/ },
  { name: 'review, nothing due', path: '/review', shows: /Nothing to review/ },
  { name: 'review round', path: '/review', save: REVIEW_SAVE, shows: /Task 1 of 2/ },
  { name: 'daily terminal', path: '/daily', shows: /pip@/ },
  {
    name: 'daily terminal, solved',
    path: '/daily',
    save: { 'plq.daily': JSON.stringify({ lastSolved: new Date().toISOString().slice(0, 10), streak: 3 }) },
    shows: /Your result/,
  },
  { name: 'explain a command', path: '/explain', shows: /explain/i },
  { name: 'level builder, empty', path: '/builder', shows: /Level builder/ },
  {
    name: 'level builder, a quiz built',
    path: '/builder',
    shows: /Level builder/,
    open: async (page) => {
      await page.getByRole('button', { name: 'Load the example quiz' }).click()
      await page.getByRole('button', { name: 'Build the files' }).click()
      await expect(page.getByLabel(/^Level file/)).toHaveValue(/export const meetTheShell: Level = \{/)
    },
  },
  {
    name: 'level builder, a challenge built',
    path: '/builder',
    shows: /Level builder/,
    open: async (page) => {
      await page.getByRole('button', { name: 'Load the example challenge' }).click()
      await page.getByRole('button', { name: 'Build the files' }).click()
      await expect(page.getByLabel(/^Test file/)).toHaveValue(/const ANSWERS = /)
    },
  },
  { name: 'recaps, nothing cleared', path: '/recap', shows: /What you learned/ },
  { name: 'recaps, everything cleared', path: '/recap', save: FULL_SAVE, shows: /absolute path/ },
  { name: 'roadmap', path: '/roadmap', shows: /The Linux path/ },
  { name: 'glossary', path: '/glossary', shows: /kernel/ },
  { name: 'glossary, one word', path: '/glossary#word-root', shows: /kernel/ },
  { name: 'spellbook, first visit', path: '/spellbook', shows: /Command spellbook/ },
  { name: 'spellbook, everything unlocked', path: '/spellbook', save: FULL_SAVE, shows: /chmod u\+x script\.sh/ },
  { name: 'page not found', path: '/no-such-page', shows: /./ },
  { name: 'level not found', path: '/level/no-such-level', shows: /Level not found/ },
  {
    name: "predict, then run: Pip's answer to a guess",
    path: `/level/${PREDICT_LEVEL.id}`,
    shows: LESSON_BUTTONS,
    open: async (page) => {
      await startTest(page)
      // Play up to the step that carries the question, guess, then run that step.
      const steps = PREDICT_LEVEL.test.kind === 'challenge' ? PREDICT_LEVEL.test.objectives : []
      const asked = steps.findIndex((step) => step.predict)
      for (const step of steps.slice(0, asked)) {
        await page.getByRole('textbox').fill(step.answer)
        await page.getByRole('textbox').press('Enter')
      }
      await page.getByRole('radio').nth(1).click()
      await page.getByRole('textbox').fill(steps[asked].answer)
      await page.getByRole('textbox').press('Enter')
      await expect(page.getByRole('status', { name: 'Your prediction' })).toBeVisible()
      // New names fade in on the folder map. Let that finish, so the page is
      // checked as the learner sees it and not half way through the fade.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
            .map((animation) => animation.finished.catch(() => undefined)),
        ),
      )
    },
  },
  ...LEVELS.flatMap((level): PageCheck[] => [
    { name: `${level.id}, lesson`, path: `/level/${level.id}`, shows: LESSON_BUTTONS },
    {
      name: `${level.id}, ${level.test.kind}`,
      path: `/level/${level.id}`,
      shows: LESSON_BUTTONS,
      open: startTest,
    },
  ]),
  ...LEVELS.filter((level) => level.tasks).flatMap((level): PageCheck[] => [
    {
      name: `${level.id}, a task with a question to answer by doing`,
      path: `/level/${level.id}`,
      shows: LESSON_BUTTONS,
      open: async (page) => {
        await startTest(page)
        await playSteps(page, upToFirstQuestion(level.tasks![0].practice.objectives))
        await expect(page.getByTestId('ask-card')).toBeVisible()
      },
    },
    {
      name: `${level.id}, a task with a question, extra large text`,
      path: `/level/${level.id}`,
      save: LARGEST_TEXT,
      shows: LESSON_BUTTONS,
      open: async (page) => {
        await startTest(page)
        await playSteps(page, upToFirstQuestion(level.tasks![0].practice.objectives))
        await expect(page.getByTestId('ask-card')).toBeVisible()
      },
    },
    {
      name: `${level.id}, a finished task`,
      path: `/level/${level.id}`,
      shows: LESSON_BUTTONS,
      open: async (page) => {
        await startTest(page)
        await playSteps(page, level.tasks![0].practice.objectives)
        await expect(page.getByRole('status', { name: 'Task done' })).toBeVisible()
      },
    },
    ...(level.knowledgeBreak ? [breakInTheMiddle(level)] : []),
    {
      name: `${level.id}, the final challenge`,
      path: `/level/${level.id}`,
      save: {
        'plq.progress': JSON.stringify({
          version: 2,
          completed: {},
          clearedAt: {},
          introSeen: true,
          secrets: {},
          bonusXp: 0,
          skippedTo: 0,
          tasksDone: { [level.id]: level.tasks!.length },
        }),
      },
      shows: /Final challenge/,
      open: async (page) => {
        if (level.test.kind !== 'challenge') return
        await playSteps(page, upToFirstQuestion(level.test.objectives))
        await expect(page.getByTestId('ask-card')).toBeVisible()
      },
    },
  ]),
  ...LEVELS.filter((level) => level.knowledgeBreak && !level.tasks).flatMap((level): PageCheck[] => [
    { name: `${level.id}, knowledge break`, path: `/level/${level.id}`, shows: LESSON_BUTTONS, open: openBreak },
    {
      name: `${level.id}, knowledge break as text`,
      path: `/level/${level.id}`,
      shows: LESSON_BUTTONS,
      open: async (page) => {
        await openBreak(page)
        await page.getByRole('button', { name: 'Read as text' }).click()
        await expect(page.getByRole('img')).toHaveCount(0)
      },
    },
    {
      name: `${level.id}, knowledge break, extra large text`,
      path: `/level/${level.id}`,
      save: LARGEST_TEXT,
      shows: LESSON_BUTTONS,
      open: openBreak,
    },
  ]),
]

for (const check of PAGES) {
  test(check.name, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    if (check.save) {
      await page.addInitScript((save) => {
        for (const [key, value] of Object.entries(save)) localStorage.setItem(key, value)
      }, check.save)
    }
    // Page view counting lives on Vercel, not on this test server. Blocking
    // it here is also what an ad blocker does: the site must run the same.
    const counted: string[] = []
    await page.route('**/_vercel/**', (route) => {
      counted.push(new URL(route.request().url()).pathname)
      return route.abort()
    })
    await page.goto(check.path)
    await expect(page.locator('#root')).toContainText(check.shows)
    await check.open?.(page)
    // Web fonts change text widths, so wait for them before measuring.
    await page.evaluate(() => document.fonts.ready)

    // No horizontal scrolling: nothing makes the page wider than the screen.
    const width = await page.evaluate(() => ({
      page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      screen: document.documentElement.clientWidth,
    }))
    expect(width.page, 'page is wider than the screen').toBeLessThanOrEqual(width.screen)

    const scan = await new AxeBuilder({ page }).analyze()
    const violations = scan.violations.map((v) => ({
      rule: v.id,
      impact: v.impact,
      help: v.help,
      where: v.nodes.map((node) => `${node.target.join(' ')}  ${node.failureSummary ?? ''}`.trim()),
    }))
    if (violations.length > 0) {
      await testInfo.attach('axe-violations', { body: JSON.stringify(violations, null, 2), contentType: 'application/json' })
    }
    expect(violations, 'axe accessibility violations').toEqual([])
    expect(errors, 'JavaScript errors on the page').toEqual([])
    expect(counted, 'the page view script is asked for once').toEqual(['/_vercel/insights/script.js'])
  })
}
