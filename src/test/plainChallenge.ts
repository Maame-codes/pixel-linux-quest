// A terminal challenge for tests only: three steps, with a "predict, then
// run" question on the second. It is the quest First Commands had before the
// level was rebuilt as tasks, kept so that the tests of the challenge player
// do not depend on what a real level asks today.

import { firstLine } from '../content/checks'
import type { ChallengeTest } from '../content/types'
import { dir, file } from '../shell'

export const PLAIN_CHALLENGE: ChallengeTest = {
  kind: 'challenge',
  seedFs: dir({
    home: dir({
      pip: dir({
        'welcome.txt': file('Welcome to Penguin Island!'),
        'island-map.txt': file('X marks the treasure.'),
        gear: dir({ 'torch.txt': file('a trusty torch') }),
      }),
    }),
  }),
  startDir: '/home/pip',
  commands: ['whoami', 'pwd', 'ls', 'cat', 'echo'],
  objectives: [
    {
      id: 'whoami',
      label: 'Find out who you are with whoami',
      hint: 'Type whoami and press Enter.',
      answer: 'whoami',
      why: 'whoami prints the name of the user you are logged in as.',
      check: (_s, last) => last.input.trim() === 'whoami' && last.code === 0,
    },
    {
      id: 'pwd',
      label: 'Print where you are with pwd',
      predict: {
        prompt: 'What do you think pwd will print?',
        options: ['Your username, pip', 'The folder you are in, as a path that starts with /', 'The names of the files here'],
        correct: 1,
        proof: (_s, last) => firstLine(last),
        explain: 'pwd prints the full path of the folder you are standing in, starting from the root, /.',
      },
      hint: 'Type pwd to see your current directory.',
      answer: 'pwd',
      why: 'pwd prints the full path of the folder you are in right now.',
      check: (_s, last) => last.input.trim() === 'pwd' && last.code === 0,
    },
    {
      id: 'ls',
      label: 'List what is here with ls',
      hint: 'Type ls to look around.',
      answer: 'ls',
      why: 'With no name after it, ls lists what is in the folder you are in.',
      check: (_s, last) => last.input.trim().split(/\s+/)[0] === 'ls' && last.code === 0,
    },
  ],
}
