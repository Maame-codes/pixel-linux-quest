// The About page, as data. Every sentence here restates something that
// README.md, CONTRIBUTING.md or CLAUDE.md already says: nothing about the
// maintainer is added that those files do not state. What only the maintainer
// can write (who they are, why they started this) is theirs to add.

import { NEW_ISSUE_URL, REPO_URL } from '../site'

/** A link in a section: a page of this site (`to`) or another site (`href`). */
export type AboutLink = {
  label: string
  /** One line under the link: what is behind it. */
  note: string
} & ({ to: string } | { href: string })

export type AboutSection = {
  id: string
  title: string
  paragraphs: string[]
  /** Short points, shown as a list under the paragraphs. */
  points?: string[]
  /** A closing line under the points. */
  after?: string
  links?: AboutLink[]
}

export const ABOUT_LINE = 'Who makes Pixel Linux Quest, how its facts are checked and how to take part.'

export const ABOUT: AboutSection[] = [
  {
    id: 'who',
    title: 'Who makes it',
    paragraphs: [
      'Pixel Linux Quest is made by Maame. It is a small hobby project, and it is free.',
      'There are no accounts and there is no backend. It is a static site, and your progress is saved only in your browser.',
    ],
    links: [
      {
        label: 'The source code on GitHub',
        note: 'The code and the lessons are public, each with its licence.',
        href: REPO_URL,
      },
    ],
  },
  {
    id: 'what',
    title: 'What it is for',
    paragraphs: [
      'It is a fun, hands-on way to learn Linux in your browser, in a retro pixel art style.',
      'You read a few short lessons with Pip the penguin, then type commands in a pretend terminal. There is nothing to install and nothing to break on your real computer.',
      'The lessons assume you have never used a terminal.',
    ],
  },
  {
    id: 'facts',
    title: 'How facts are checked',
    paragraphs: ['Accuracy matters a lot here. This is what is done about it:'],
    points: [
      'One rule comes first: every technical fact in a lesson must be true on a real Linux system.',
      'Whoever writes a change and is not sure of a fact says so in the pull request, so it can be checked.',
      'Error messages in the pretend terminal are written to match the real tools (GNU coreutils and bash). In the spot the mistake levels, a test fails if the terminal prints anything other than the real error line.',
      'Anyone can report a wrong fact with a Lesson correction issue. The form asks where it is, what it says now, what it should say and how you know.',
      'The maintainer reviews each change before it is merged.',
    ],
    after: 'A mistake can still get through. If you spot one, please report it.',
    links: [
      {
        label: 'Report a wrong fact',
        note: 'Pick "Lesson correction" on the page that opens.',
        href: NEW_ISSUE_URL,
      },
    ],
  },
  {
    id: 'built',
    title: 'How it is built',
    paragraphs: [
      'Pixel Linux Quest is built with Claude Code, an AI coding assistant. The maintainer reviews the changes and is the one who merges them.',
      'Every change goes in through a pull request, and the automatic tests and the build must pass first.',
    ],
    links: [
      {
        label: 'The rules the project is built to',
        note: 'CLAUDE.md, the project notes that the work follows.',
        href: `${REPO_URL}/blob/main/CLAUDE.md`,
      },
    ],
  },
  {
    id: 'contribute',
    title: 'How to contribute',
    paragraphs: [
      'Ideas, bug reports, lesson corrections, new levels and new Break Room mini games are all welcome.',
      'Not sure where to start? Open an issue first, and it can be talked through before you write anything.',
      'Everyone taking part follows the Code of Conduct. Contributions take the licences of the project: MIT for code, and CC BY-NC 4.0 for lesson text and pixel art.',
    ],
    links: [
      {
        label: 'Read the contributor guide',
        note: 'CONTRIBUTING.md: how to run the site, add a level or a mini game, and the content rules.',
        href: `${REPO_URL}/blob/main/CONTRIBUTING.md`,
      },
      {
        label: 'Build a level',
        note: 'A form that writes the files for a new level. Nothing you type there is saved or sent.',
        to: '/builder',
      },
      {
        label: 'Open an issue',
        note: 'A bug report, a lesson correction, a level idea or a mini game idea.',
        href: NEW_ISSUE_URL,
      },
      {
        label: 'Code of Conduct',
        note: 'How everyone here treats each other.',
        href: `${REPO_URL}/blob/main/CODE_OF_CONDUCT.md`,
      },
    ],
  },
]
