import { namedPath, ran } from '../checks'
import { dir, file, getNode, isDir, isFile } from '../../shell'
import type { Level } from '../types'

const seedFs = dir({
  home: dir({
    pip: dir({
      'list.txt': file('torch, rope, fish'),
      'old-trips': dir(),
    }),
  }),
})

export const packABag: Level = {
  id: 'w2-l6-pack-a-bag',
  world: 2,
  level: 6,
  title: 'Pack a Bag',
  blurb: 'Read a list, make a folder for the trip and put a file in it.',
  xp: 50,
  lessonPages: [
    'Pip is going on a trip and left a packing list. `cat NAME` prints what is in a file, so `cat list.txt` shows the list.',
    '`mkdir NAME` makes a new directory, `cd NAME` steps into it, and `touch NAME` creates an empty file where you are standing.',
  ],
  recap: [
    '`cat NAME` prints what is in a file.',
    '`mkdir NAME` makes a directory, and `cd NAME` moves you into it.',
    '`touch NAME` creates an empty file in the directory you are in.',
  ],
  test: {
    kind: 'challenge',
    seedFs,
    startDir: '/home/pip',
    commands: ['ls', 'cat', 'cd', 'mkdir', 'touch', 'pwd'],
    objectives: [
      {
        id: 'read',
        label: 'Read the packing list in list.txt',
        hint: 'cat prints a file. Give it the name of the list.',
        answer: 'cat list.txt',
        check: (shell, last) => ran(last, 'cat') && namedPath(last, shell, '/home/pip/list.txt'),
      },
      {
        id: 'mkdir',
        label: 'Make a directory called bag',
        hint: 'mkdir makes a directory. Call it bag.',
        answer: 'mkdir bag',
        check: (shell) => isDir(getNode(shell.fs, '/home/pip/bag')),
      },
      {
        id: 'cd',
        label: 'Move into bag',
        hint: 'Step inside the new directory with cd.',
        answer: 'cd bag',
        check: (shell) => shell.cwd === '/home/pip/bag',
      },
      {
        id: 'touch',
        label: 'Create torch.txt inside it',
        hint: 'touch creates an empty file. Call it torch.txt.',
        answer: 'touch torch.txt',
        check: (shell) => isFile(getNode(shell.fs, '/home/pip/bag/torch.txt')),
      },
      {
        id: 'where',
        label: 'Check which folder you are in',
        hint: 'You learned this in an earlier level.',
        answer: 'pwd',
        recall: true,
        check: (_shell, last) => ran(last, 'pwd'),
      },
    ],
  },
}
