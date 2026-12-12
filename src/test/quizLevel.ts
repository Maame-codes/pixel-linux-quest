// Levels for tests only. They are not in LEVELS, so the site never shows them.
//
// Every level of Worlds 1 and 2 is built to the Lesson standard now (tasks in
// the terminal), so no real level is "lesson pages, a knowledge break, then a
// quiz" any more. The code for that kind of level is still used by the levels
// not rebuilt yet, and these two keep it tested: QUIZ_LEVEL has a comic
// between its lesson and its quiz, PLAIN_QUIZ_LEVEL has none.
//
// In a test file:
//
//   vi.mock('../content/levels', async (original) =>
//     (await import('../test/quizLevel')).withQuizLevels(await original()))

import type { Level } from '../content/types'
import { PLAIN_LEVEL } from './plainLevel'

export const QUIZ_LEVEL: Level = {
  id: 'w1-l8-quiz-with-a-comic',
  world: 1,
  level: 8,
  title: 'A quiz with a comic',
  blurb: 'A level for tests: lesson pages, a knowledge break, then a quiz.',
  xp: 40,
  knowledgeBreak: 'a-hobby-in-helsinki',
  lessonPages: [
    'Linux is a free, open-source **operating system**: the software that runs a computer and lets programs use its hardware.',
    'Strictly speaking, "Linux" is the **kernel**: the core that talks to the hardware. Paired with tools from the **GNU** project, it makes a complete system, which is why you sometimes see the name **GNU/Linux**.',
    '"Open source" means anyone can read, change and share the code. You drive it all by typing commands into a **shell**.',
    'Today it runs most web servers, the cloud and Android phones.',
  ],
  recap: [
    'Linux is a free, open-source operating system, first shared in 1991.',
    'Strictly speaking, Linux is the **kernel**, and with the GNU tools it makes a complete system.',
  ],
  test: {
    kind: 'quiz',
    questions: [
      {
        prompt: 'Who wrote the first Linux kernel in 1991?',
        options: ['Richard Stallman', 'Linus Torvalds', 'Ken Thompson', 'Tim Berners-Lee'],
        correct: 1,
        explain: 'Linus Torvalds, then a student in Helsinki, wrote the first Linux kernel in 1991.',
      },
      {
        prompt: 'What does it mean that Linux is "open source"?',
        options: [
          'The source code is kept secret',
          'It only runs on one brand of computer',
          'Anyone can read, change and share the source code',
          'You must buy a yearly licence to use it',
        ],
        correct: 2,
        explain: 'Open source means the code is public: anyone can study it, modify it and share it.',
      },
      {
        prompt: 'Technically, the word "Linux" refers to which part of the system?',
        options: ['The kernel at the core', 'The web browser', 'The desktop wallpaper', 'The keyboard layout'],
        correct: 0,
        explain: 'Linux is the kernel. Combined with GNU tools it forms the full system, sometimes called GNU/Linux.',
      },
      {
        prompt: 'Which idea best captures the Unix/Linux philosophy?',
        options: [
          'One giant program should do everything',
          'Small tools that each do one job well, combined together',
          'Users should never touch a keyboard',
          'Programs must never share their output',
        ],
        correct: 1,
        explain: 'Linux favours small, focused tools you can combine.',
      },
      {
        prompt: 'What do you use to type commands for Linux to run?',
        options: ['A shell', 'A bootloader', 'A package', 'The firmware'],
        correct: 0,
        explain: 'A shell, such as bash, reads each command you type and runs it.',
      },
    ],
  },
}

export const PLAIN_QUIZ_LEVEL: Level = {
  ...QUIZ_LEVEL,
  id: 'w1-l9-quiz-without-a-comic',
  level: 9,
  title: 'A quiz without a comic',
  blurb: 'A level for tests: lesson pages, then a quiz.',
  knowledgeBreak: undefined,
}

const TEST_LEVELS = [QUIZ_LEVEL, PLAIN_QUIZ_LEVEL, PLAIN_LEVEL]

type LevelsModule = typeof import('../content/levels')

/** The real levels module, with `getLevel` also finding the test levels. */
export function withQuizLevels(real: LevelsModule): LevelsModule {
  return { ...real, getLevel: (id: string) => TEST_LEVELS.find((level) => level.id === id) ?? real.getLevel(id) }
}
