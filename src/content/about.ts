// The About page (/about), as data. The wording is the agreed copy in
// design-reference/redesign-2/copy.md. Three facts in it were checked before
// use, and must be checked again when they change:
//   TEST_COUNT_LINE   the number of unit tests `npm run test` reports, rounded
//                     down to the hundred below (1,984 when this was written)
//   November 2026     the project's repository went up on 18 November 2026
//   December 2026     three worlds have levels, 15 in all (about.test.ts
//                     checks this against the content), and the redesign
// The page names no one and holds no personal details.

import { CONTRIBUTING_URL, NEW_ISSUE_URL, REPO_URL } from '../site'

/** A link under a section: a page of this site (`to`) or another site (`href`). */
export type AboutLink = { label: string } & ({ to: string } | { href: string })

export const ABOUT_LABEL = 'About'
export const ABOUT_HEADLINE = 'Linux should be fun to learn.'
export const ABOUT_LEAD =
  'Pixel Linux Quest is a free, open source way to learn the Linux command line, one small level at a time.'

export const WHY = {
  title: 'Why it was created',
  paragraphs: [
    'Learning Linux usually starts with a wall of text. Long chapters, dry slides, and a blinking cursor that gives nothing away. Plenty of people give up before they ever type a command.',
    'That is a waste, because Linux is fun once you get your hands on it. It is a world to explore: hidden folders, strange commands, and the small thrill of making a computer do exactly what you asked.',
    'So Pixel Linux Quest throws out the boring parts. No lectures. No hour-long videos. You get a penguin called Pip, a map of islands, and a terminal where nothing can go wrong. You learn by doing, a few minutes at a time, and you pick up badges and hats along the way.',
    'It began in November 2026, when its founder, a DevOps engineer, got bored with a traditional Linux course and decided to build the one she wished existed.',
  ],
}

export type Belief = { icon: 'medal' | 'terminal' | 'check'; title: string; text: string }

export const BELIEFS = {
  title: 'What we believe',
  items: [
    { icon: 'medal', title: 'Fun first', text: 'If a lesson feels like homework, we rewrite it.' },
    { icon: 'terminal', title: 'Learn by doing', text: 'You type real commands early and often. Reading comes second.' },
    {
      icon: 'check',
      title: 'Every fact checked',
      text: 'Commands and their output have to match a real Linux system before a lesson goes live.',
    },
  ] satisfies Belief[],
}

/** How many unit tests there are, rounded down to the hundred below. */
export const TEST_COUNT_FLOOR = '1,900'

export const MADE = {
  title: 'How it is made',
  paragraphs: [
    'The whole project is open source, so anyone can read the code, check a lesson or suggest a fix.',
    `It is built with the help of AI coding tools and reviewed by a person. More than ${TEST_COUNT_FLOOR} automated tests run on every change.`,
    'The topics follow the outline of a well known introductory Linux course. We are independent and not affiliated with any course provider.',
  ],
  links: [
    { label: 'Read the code', href: REPO_URL },
    { label: 'The rules the project is built to', href: `${REPO_URL}/blob/main/CLAUDE.md` },
  ] satisfies AboutLink[],
}

export type StoryStep = { when: string; text: string; done: boolean }

export const STORY = {
  title: 'The story so far',
  steps: [
    { when: 'November 2026', text: 'The first version goes live.', done: true },
    { when: 'December 2026', text: 'Three worlds open, with 15 levels and a new look.', done: true },
    { when: 'Next', text: 'Process Peaks, Text Tundra and Script Castle complete the beginner path.', done: false },
    { when: 'Later', text: 'Intermediate and Professional Linux, then a DevOps Engineer roadmap.', done: false },
  ] satisfies StoryStep[],
}

export const INVOLVED = {
  title: 'Get involved',
  text: 'Spotted a mistake, or have an idea for a level? We read everything.',
  buttons: [
    { label: 'Suggest an idea', href: NEW_ISSUE_URL },
    { label: 'Contribute on GitHub', href: CONTRIBUTING_URL },
  ],
  links: [
    { label: 'Report a wrong fact', href: `${REPO_URL}/issues/new?template=lesson_correction.yml` },
    { label: 'Build a level', to: '/builder' },
  ] satisfies AboutLink[],
}

export const READY = 'Ready for your first command?'
