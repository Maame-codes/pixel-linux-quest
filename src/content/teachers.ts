// The For teachers page (/teachers): how to use the site in a lesson, how to
// embed the mini terminal, how save codes move progress, and a printable
// worksheet for World 1.
//
// Every statement here must match what the site does. Numbers come from the
// content (LEVELS, the skip tests, the practice pool), never typed by hand,
// and button names are the ones the settings page shows (a test checks the
// ones it can). No time estimates, no age or curriculum claims, and no
// feature that does not exist.

import { DEFAULT_EMBED_TASK, EMBED_PATH } from '../game/embed'
import { SITE_URL } from '../site'
import { LEVELS } from './levels'
import { PRACTICE_TASKS } from './practice'
import { getSkipTest, SKIP_MAX_MISSED } from './skipTests'
import { WORLDS } from './worlds'

/** The privacy line, word for word as in the footer and the README. */
export const PRIVACY_LINE =
  'Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site.'

/** The worlds that have levels today, with how many. */
export function releasedWorlds(): { world: number; name: string; levels: number }[] {
  return WORLDS.map((w) => ({
    world: w.num,
    name: w.name,
    levels: LEVELS.filter((l) => l.world === w.num).length,
  })).filter((w) => w.levels > 0)
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "6 quiz questions" or "4 quiz questions and 5 terminal tasks", from the skip test itself. */
function skipTestSize(world: number): string {
  const test = getSkipTest(world)
  if (!test) return ''
  const questions = plural(test.questions.length, 'quiz question', 'quiz questions')
  if (test.tasks.length === 0) return questions
  return `${questions} and ${plural(test.tasks.length, 'terminal task', 'terminal tasks')}`
}

const TEST_NAMES = { challenge: 'a terminal challenge', quiz: 'a quiz', spot: 'spot the mistake' }

/**
 * How the levels are built, counted from the content: the levels made of
 * tasks (the Lesson standard), and what the other levels end with.
 */
export function levelKinds(): string {
  const inTasks = LEVELS.filter((l) => l.tasks !== undefined)
  const others = LEVELS.filter((l) => l.tasks === undefined)
  const tests = (['challenge', 'quiz', 'spot'] as const).filter((kind) => others.some((l) => l.test.kind === kind)).map((kind) => TEST_NAMES[kind])
  const list = tests.length > 1 ? `${tests.slice(0, -1).join(', ')} or ${tests[tests.length - 1]}` : tests[0]
  const parts: string[] = []
  if (inTasks.length > 0) {
    parts.push(
      `${plural(inTasks.length, 'level is', 'levels are')} made of tasks in the terminal: in each task the student reads a few short pages, types commands and answers questions by running them, and the level ends with a final challenge.`,
    )
  }
  if (others.length > 0) {
    parts.push(`${inTasks.length > 0 ? 'The other levels are' : 'A level is'} 2 to 4 short lesson pages, then a test: ${list}.`)
  }
  return parts.join(' ')
}

export type TeacherFact = {
  id: string
  title: string
  /** Short markdown: paragraphs, `code` and **bold**. */
  body: string
}

/** Section 1: what a teacher needs to know before a lesson. */
export function lessonFacts(): TeacherFact[] {
  const worlds = releasedWorlds()
  const levelTotal = worlds.reduce((sum, w) => sum + w.levels, 0)
  const missed = plural(SKIP_MAX_MISSED, 'item', 'items')
  return [
    {
      id: 'browser',
      title: 'Nothing to install',
      body: 'The site runs in a web browser, on a computer, a tablet or a phone. There is nothing to install, and the terminal is a pretend one inside the page, so nothing a student types can change the real computer.',
    },
    {
      id: 'accounts',
      title: 'Start straight away',
      body: 'Students can start straight away in a web browser: they open the site and begin.',
    },
    {
      id: 'content',
      title: 'What is there now',
      body: `${plural(worlds.length, 'world is', 'worlds are')} open, with ${plural(levelTotal, 'level', 'levels')} in all. ${levelKinds()}`,
    },
    {
      id: 'progress',
      title: 'Where progress is saved',
      body: 'Progress is saved in the browser the student used, on that device, and nowhere else. A different computer or a different browser starts from zero, and a school computer that is wiped or has its browser data cleared loses the progress. A save code carries it over: see the steps below.',
    },
    {
      id: 'order',
      title: 'Worlds open in order',
      body: `Clearing every level of a world opens the next one. A student who already knows some Linux can take a skip ahead test for World 2 (${skipTestSize(2)}) or World 3 (${skipTestSize(3)}): on the map, select the locked world and choose **Skip ahead**. At most ${missed} may be missed. Passing opens the world but clears no level, so it gives no XP and no badge, and the skipped levels stay playable. Not passing costs nothing, and the test can be taken again.`,
    },
    {
      id: 'sandbox',
      title: 'A sandbox that is safe to break',
      body: 'The sandbox (in the Practice menu) is a terminal on a pretend Linux system with every command and no tasks. Students can even destroy the pretend system, and **Reset** puts it back. The real computer is never touched.',
    },
    {
      id: 'display',
      title: 'Text size and motion',
      body: 'The Settings button at the top of every page has **Text size** (Normal, Large or Extra large) and **Reduce motion**, which stops the animations. Both are remembered in that browser.',
    },
    {
      id: 'offline',
      title: 'Offline and as an app',
      body: 'After the first visit, the site also opens with no internet connection. Where the browser can install websites, Settings shows **Install as an app**. On iPhone and iPad, tap Share, then Add to Home Screen.',
    },
    {
      id: 'counted',
      title: 'What is counted',
      body: `The privacy line of the site, word for word: "${PRIVACY_LINE}" The count is of pages opened, with no cookies. What a student types in the terminal is not sent anywhere.`,
    },
    {
      id: 'none',
      title: 'What there is not',
      body: 'There is no class dashboard and no teacher view. The site cannot show you a student’s progress or send it to you. To see how far a student is, look at their own screen: the map and the Badges page show what they have cleared.',
    },
  ]
}

/** The address of the mini terminal. */
export const EMBED_URL = `${SITE_URL}${EMBED_PATH}`

/** The iframe snippet, the same one the README gives. */
export function embedSnippet(src: string = EMBED_URL): string {
  return [
    '<iframe',
    `  src="${src}"`,
    '  title="Pixel Linux Quest mini terminal: try a Linux command"',
    '  width="480"',
    '  height="460"',
    '  loading="lazy"',
    '  style="border: 0; max-width: 100%"',
    '></iframe>',
  ].join('\n')
}

/** Every command that has a task in the practice pool, in pool order. */
export const EMBED_COMMANDS: string[] = [...new Set(PRACTICE_TASKS.map((t) => t.command))]

/** A few real task ids: the second task of the first three commands that have one. */
export const EMBED_EXAMPLE_TASKS: string[] = EMBED_COMMANDS.flatMap((command) => {
  const second = PRACTICE_TASKS.filter((t) => t.command === command)[1]
  return second ? [second.id] : []
}).slice(0, 3)

/** What the embed does, as short markdown points. */
export function embedFacts(): string[] {
  const exampleCommand = EMBED_COMMANDS.includes('cd') ? 'cd' : EMBED_COMMANDS[0]
  const exampleTask = EMBED_EXAMPLE_TASKS[0]
  const defaultTask = PRACTICE_TASKS.find((t) => t.id === DEFAULT_EMBED_TASK)
  return [
    `The frame shows one practice task with a working terminal, a hint, and "Solved!" when the task is done. Then **Try another** gives the next task for the same command.`,
    `To choose the command, add it to the address: \`${EMBED_PATH}?command=${exampleCommand}\` shows the first task for \`${exampleCommand}\`.`,
    `To choose one task, use its id: \`${EMBED_PATH}?task=${exampleTask}\`. An id is the command and a number, such as ${EMBED_EXAMPLE_TASKS.map((id) => `\`${id}\``).join(', ')}.`,
    `Anything unknown shows the default task${defaultTask ? `, which is about \`${defaultTask.command}\`` : ''}.`,
    'The terminal has the commands of the world that teaches the task’s command, and of the worlds before it.',
    'The mini terminal saves nothing in the student’s browser: no progress and no scores. Its visits are counted like any other page of the site.',
    '"Learn more at Pixel Linux Quest" opens the site in a new tab.',
  ]
}

export type StepList = { title: string; steps: string[] }

/** Section 3: moving progress with a save code. Button names as the settings page shows them. */
export const SAVE_CODE_BUTTONS = {
  settings: 'Settings',
  exportCode: 'Export save code',
  copy: 'Copy',
  done: 'Done',
  importCode: 'Import save code',
  field: 'Paste your save code',
  check: 'Check code',
  confirm: 'Yes, replace it',
  loaded: 'Save code loaded. Welcome back!',
} as const

export const SAVE_CODE_STEPS: StepList[] = [
  {
    title: 'On the computer that has the progress',
    steps: [
      `Open **${SAVE_CODE_BUTTONS.settings}**, the gear button at the top of the page.`,
      `Choose **${SAVE_CODE_BUTTONS.exportCode}**. A code appears: one line of text that starts with \`PLQ1.\``,
      `Choose **${SAVE_CODE_BUTTONS.copy}**, or select the code and copy it by hand, then **${SAVE_CODE_BUTTONS.done}**.`,
      'Keep the code somewhere the student can reach later, such as a document of their own.',
    ],
  },
  {
    title: 'On the other computer or browser',
    steps: [
      `Open **${SAVE_CODE_BUTTONS.settings}** and choose **${SAVE_CODE_BUTTONS.importCode}**.`,
      `Paste the code into the field "${SAVE_CODE_BUTTONS.field}" and choose **${SAVE_CODE_BUTTONS.check}**.`,
      `The page says how many cleared levels the code holds. Choose **${SAVE_CODE_BUTTONS.confirm}**.`,
      `The page says "${SAVE_CODE_BUTTONS.loaded}" and the progress is there.`,
    ],
  },
]

export const SAVE_CODE_NOTES: string[] = [
  'Loading a code replaces everything saved in that browser, and it cannot be undone. On a shared computer, the next student loads their own code.',
  'A code holds everything the site saved in that browser, settings included. Students copy and paste it themselves: nothing is sent to a server.',
  'A code that was cut short or changed by accident is refused with a message, and nothing is changed.',
  'A save code is not proof of work. It is plain data, and the site cannot check who earned it.',
]

/** The licence note. It says only what the README's licence section says. */
export const LICENCE_NOTE =
  `The lesson text, the quizzes and the pixel art are under the CC BY-NC 4.0 licence: you may share and adapt them with credit ("Pixel Linux Quest", ${SITE_URL}), but not sell them or use them commercially. The worksheet below is content of the site, so the same licence covers it. The code is under the MIT licence.`

/** The credit printed at the foot of the worksheet. */
export const WORKSHEET_CREDIT = `Pixel Linux Quest, ${SITE_URL}. Licence: CC BY-NC 4.0.`

// ---------------------------------------------------------------------------
// The World 1 worksheet. Original questions, each one answered by World 1's
// own lesson pages. `source` names the level that teaches the answer and
// `evidence` quotes words of that level's lesson pages or recap, which a test
// looks for, so a changed lesson cannot leave a wrong answer here.
// ---------------------------------------------------------------------------

export const WORKSHEET_WORLD = 1

export type ShortQuestion = {
  prompt: string
  /** Lines to write on. */
  lines: number
  answer: string
  source: string
  evidence: string[]
}

export type MatchPair = {
  /** A glossary word that a World 1 lesson uses in bold. */
  term: string
  meaning: string
  source: string
}

export type FamilyRow = {
  family: string
  /** The package manager, as the lesson names it. */
  manager: string
  /** The distros the lesson lists for this family. */
  distros: string[]
}

const L1 = 'w1-l1-what-is-linux'
const L2 = 'w1-l2-distro-families'
const L3 = 'w1-l3-how-it-boots'

export const WORKSHEET = {
  title: 'Penguin Island worksheet',
  intro: 'Answer after you have read the three lessons of World 1.',
  short: {
    title: 'Part A: Short answers',
    questions: [
      {
        prompt: 'Who wrote the first version of Linux, and in which year?',
        lines: 1,
        answer: 'Linus Torvalds, in 1991.',
        source: L1,
        evidence: ['Linus Torvalds', '1991'],
      },
      {
        prompt: 'What does "open source" mean?',
        lines: 2,
        answer: 'Anyone can read, change and share the code.',
        source: L1,
        evidence: ['anyone can read, change and share the code'],
      },
      {
        prompt: 'Linux follows an idea from Unix about how tools should be built. What is the idea?',
        lines: 2,
        answer: 'Build small tools that each do one job well, then combine them.',
        source: L1,
        evidence: ['small tools that each do one job well', 'combine them'],
      },
      {
        prompt: 'Name two places where Linux runs today.',
        lines: 2,
        answer: 'Any two of: most web servers, the cloud, Android phones, the world’s fastest supercomputers.',
        source: L1,
        evidence: ['most web servers', 'the cloud', 'Android phones', 'fastest supercomputers'],
      },
      {
        prompt: 'Different distributions use different tools. What do they all have in common underneath?',
        lines: 2,
        answer: 'They all run the same Linux kernel.',
        source: L2,
        evidence: ['they all run the same Linux kernel'],
      },
      {
        prompt: 'On most distributions, which program has process id 1, and what does it do?',
        lines: 2,
        answer: 'systemd, the init program. It starts all the other services and then shows the login prompt.',
        source: L3,
        evidence: ['systemd', 'process id 1', 'starts all the other services', 'login'],
      },
    ] as ShortQuestion[],
  },
  match: {
    title: 'Part B: Match the word to its meaning',
    line: 'Write the letter of the right meaning next to each word.',
    // The words in the order they are printed.
    pairs: [
      { term: 'kernel', meaning: 'The core of the system, which talks to the hardware.', source: L1 },
      { term: 'shell', meaning: 'What you type commands into.', source: L1 },
      {
        term: 'distribution',
        meaning: 'The Linux kernel bundled with programs and tools, ready to install and use.',
        source: L2,
      },
      { term: 'package manager', meaning: 'A distribution family’s way of installing software.', source: L2 },
      {
        term: 'firmware',
        meaning: 'Built into the computer. It runs first when you press the power button.',
        source: L3,
      },
      { term: 'bootloader', meaning: 'Its one job is to load the kernel into memory and start it.', source: L3 },
      { term: 'init', meaning: 'The very first program the kernel starts.', source: L3 },
    ] as MatchPair[],
    // The order the meanings are printed in: indexes into `pairs`.
    meaningOrder: [4, 2, 6, 0, 5, 1, 3],
  },
  families: {
    title: 'Part C: Distribution families',
    line: 'For each family, write its package manager and one distribution that belongs to it.',
    rows: [
      { family: 'Debian family', manager: 'apt', distros: ['Debian', 'Ubuntu', 'Linux Mint'] },
      { family: 'Red Hat family', manager: 'dnf', distros: ['Fedora', 'RHEL', 'Rocky'] },
      { family: 'Arch family', manager: 'pacman', distros: ['Arch', 'Manjaro'] },
      { family: 'SUSE family', manager: 'zypper', distros: ['openSUSE'] },
    ] as FamilyRow[],
    source: L2,
  },
  boot: {
    title: 'Part D: How a system boots',
    line: 'Number the steps from 1 (first) to 5 (last).',
    // The right order, first to last.
    order: ['firmware', 'bootloader', 'kernel', 'init', 'login'],
    // The order the steps are printed in: indexes into `order`.
    printed: [2, 4, 0, 3, 1],
    source: L3,
  },
  key: {
    title: 'Answer key, for the teacher',
    line: 'Every answer comes from the World 1 lessons. Accept any wording that means the same.',
  },
}

const LETTERS = 'ABCDEFGHIJ'

/** The meanings as printed: a letter and the text. */
export function matchMeanings(): { letter: string; meaning: string }[] {
  const { pairs, meaningOrder } = WORKSHEET.match
  return meaningOrder.map((pairIndex, i) => ({ letter: LETTERS[i], meaning: pairs[pairIndex].meaning }))
}

/** The key for Part B: each word with the letter of its meaning. */
export function matchKey(): { term: string; letter: string }[] {
  const { pairs, meaningOrder } = WORKSHEET.match
  return pairs.map((pair, pairIndex) => ({ term: pair.term, letter: LETTERS[meaningOrder.indexOf(pairIndex)] }))
}

/** The boot steps as printed. */
export function bootPrinted(): string[] {
  return WORKSHEET.boot.printed.map((i) => WORKSHEET.boot.order[i])
}

/** The key for Part D: each printed step with its number. */
export function bootKey(): { step: string; number: number }[] {
  return WORKSHEET.boot.printed.map((i) => ({ step: WORKSHEET.boot.order[i], number: i + 1 }))
}
