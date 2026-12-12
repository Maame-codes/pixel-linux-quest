// A whole level for tests only: three lesson pages, then a terminal quest of
// four steps with hints. It is Dig a Folder as it was before the level was
// rebuilt as tasks, kept so that the tests of the challenge player and of
// Show me do not depend on what a real level asks today. It is not in LEVELS:
// `withQuizLevels` in quizLevel.ts makes it open at its own address in a test.

import { firstLine } from '../content/checks'
import { dir, file, getNode, isDir, isFile } from '../shell'
import type { Level } from '../content/types'

const seedFs = dir({
  home: dir({
    pip: dir({
      'notes.txt': file('Pip’s notes: find the treasure. bring snacks.'),
      snacks: dir({ 'fish.txt': file('><>  ><>  ><>') }),
    }),
  }),
})

export const PLAIN_LEVEL: Level = {
  id: 'w2-l9-a-plain-quest',
  world: 2,
  level: 4,
  title: 'Dig a Folder',
  blurb: 'Make a directory, step inside it, and create a file.',
  xp: 50,
  lessonPages: [
    'On Linux, folders are called **directories**. Everything lives in one big tree that starts at `/` (the root). Your home on this island is `/home/pip`, and `~` is a handy shortcut for it.',
    'Two commands build things:\n\n- `mkdir NAME` makes a new directory.\n- `touch NAME` creates a new, empty file.\n\nTo go inside a directory you just made, use `cd NAME`. And `cd ..` steps back up one level.',
    'Can’t see what you made? `ls` lists everything in the directory you are standing in. Type it any time to look around.',
  ],
  recap: [
    'Folders are called **directories**, and they all live in one tree that starts at `/`.',
    '`mkdir NAME` makes a directory, and `touch NAME` makes an empty file.',
    '`ls` shows what you made.',
  ],
  sources: [
    { title: 'mkdir(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/mkdir.1.html' },
    { title: 'touch(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/touch.1.html' },
    { title: 'hier(7) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man7/hier.7.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs,
    startDir: '/home/pip',
    commands: ['ls', 'pwd', 'cd', 'mkdir', 'touch', 'cat', 'echo', 'whoami'],
    objectives: [
      {
        id: 'look',
        label: 'Look around with ls',
        predict: {
          prompt: 'Pip left a file and a folder here. Do you think ls will show both?',
          options: ['Only the file', 'Yes, files and folders together', 'Only the folder'],
          correct: 1,
          proof: (_s, last) => firstLine(last),
          explain: 'ls lists everything in a folder, files and folders alike. Here, snacks is the folder.',
        },
        hint: 'First, look around. Type ls and press Enter.',
        answer: 'ls',
        why: 'With nothing after it, ls lists the folder you are in.',
        check: (_shell, last) => last.input.trim().split(/\s+/)[0] === 'ls' && last.code === 0,
      },
      {
        id: 'mkdir',
        label: 'Make a directory called treasure',
        hint: 'See notes.txt and snacks? Now make a new directory called treasure.',
        answer: 'mkdir treasure',
        why: 'mkdir makes a new, empty directory with the name you give it.',
        check: (shell) => isDir(getNode(shell.fs, `${shell.home}/treasure`)),
      },
      {
        id: 'cd',
        label: 'Move into treasure',
        hint: 'Directory made! Step inside it with cd.',
        answer: 'cd treasure',
        why: 'cd changes the folder you are in, and treasure is right here, so its name is enough.',
        check: (shell) => shell.cwd === `${shell.home}/treasure`,
      },
      {
        id: 'touch',
        label: 'Create map.txt inside it',
        hint: 'You are in. Create an empty file called map.txt with touch.',
        answer: 'touch map.txt',
        why: 'touch creates an empty file when no file with that name exists yet.',
        check: (shell) => isFile(getNode(shell.fs, `${shell.home}/treasure/map.txt`)),
      },
    ],
  },
}
