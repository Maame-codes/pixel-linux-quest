// Two filled-in drafts for the level builder (/builder): one quiz and one
// challenge. "Load an example" puts one in the form, and the tests check
// that the files built from them are valid levels. They are examples only,
// not levels of the game.

import type { LevelDraft } from '../game/levelBuilder'

export const EXAMPLE_QUIZ: LevelDraft = {
  id: 'w1-l4-meet-the-shell',
  world: '1',
  level: '4',
  title: 'Meet the Shell',
  blurb: 'What a shell is, and how to read the prompt it shows you.',
  xp: '40',
  lessonPages: [
    'A **shell** is a program that reads the commands you type and runs them. On most Linux systems the shell you get is called **bash**.',
    'The shell shows a **prompt** when it is ready for you, for example `pip@island:~$`. It says who you are (`pip`), which machine you are on (`island`) and where you are. `~` is short for your home directory.',
    "Type a command and press Enter to run it. Small and capital letters are different on Linux: `ls` is a command, `LS` is not.",
  ],
  recap: [
    'The shell reads what you type and runs it. On most Linux systems it is bash.',
    'The prompt tells you who you are, which machine you are on and which directory you are in.',
    'Linux tells small and capital letters apart, in commands and in file names.',
  ],
  kind: 'quiz',
  questions: [
    {
      prompt: 'What does a shell do?',
      options: [
        'It reads the commands you type and runs them',
        'It keeps the computer cool',
        'It draws the desktop wallpaper',
        'It connects the computer to the internet',
      ],
      correct: 0,
      explain: 'A shell reads each command you type and runs it for you.',
    },
    {
      prompt: 'Which of these is the shell on most Linux systems?',
      options: ['GRUB', 'bash', 'ext4', 'GNOME'],
      correct: 1,
      explain: 'bash is the usual shell. GRUB is a bootloader, ext4 is a filesystem and GNOME is a desktop.',
    },
    {
      prompt: 'In the prompt pip@island:~$ what does ~ stand for?',
      options: ['The root of the whole system', 'The last command you ran', 'Your home directory', 'A hidden file'],
      correct: 2,
      explain: '~ is short for your home directory, here /home/pip.',
    },
    {
      prompt: 'You typed a command. Which key runs it?',
      options: ['Tab', 'Esc', 'Shift', 'Enter'],
      correct: 3,
      explain: 'Enter sends the line to the shell, which then runs it.',
    },
    {
      prompt: 'You type LS in capital letters instead of ls. What happens?',
      options: [
        'The same as ls, capitals do not matter',
        'The shell says the command was not found',
        'The computer restarts',
        '',
      ],
      correct: 1,
      explain: 'Linux tells small and capital letters apart, so LS is a different name, and no command has it.',
    },
  ],
  startDir: '/home/pip',
  commands: '',
  files: '',
  objectives: [],
}

export const EXAMPLE_CHALLENGE: LevelDraft = {
  id: 'w2-l6-pack-a-bag',
  world: '2',
  level: '6',
  title: 'Pack a Bag',
  blurb: 'Read a list, make a folder for the trip and put a file in it.',
  xp: '50',
  lessonPages: [
    'Pip is going on a trip and left a packing list. `cat NAME` prints what is in a file, so `cat list.txt` shows the list.',
    '`mkdir NAME` makes a new directory, `cd NAME` steps into it, and `touch NAME` creates an empty file where you are standing.',
  ],
  recap: [
    '`cat NAME` prints what is in a file.',
    '`mkdir NAME` makes a directory, and `cd NAME` moves you into it.',
    '`touch NAME` creates an empty file in the directory you are in.',
  ],
  kind: 'challenge',
  questions: [],
  startDir: '/home/pip',
  commands: 'ls cat cd mkdir touch pwd',
  files: '/home/pip/list.txt = torch, rope, fish\n/home/pip/old-trips/',
  objectives: [
    {
      id: 'read',
      label: 'Read the packing list in list.txt',
      hint: 'cat prints a file. Give it the name of the list.',
      answer: 'cat list.txt',
      recall: false,
      check: 'ranOn',
      command: 'cat',
      path: '/home/pip/list.txt',
    },
    {
      id: 'mkdir',
      label: 'Make a directory called bag',
      hint: 'mkdir makes a directory. Call it bag.',
      answer: 'mkdir bag',
      recall: false,
      check: 'dir',
      command: '',
      path: '/home/pip/bag',
    },
    {
      id: 'cd',
      label: 'Move into bag',
      hint: 'Step inside the new directory with cd.',
      answer: 'cd bag',
      recall: false,
      check: 'cwd',
      command: '',
      path: '/home/pip/bag',
    },
    {
      id: 'touch',
      label: 'Create torch.txt inside it',
      hint: 'touch creates an empty file. Call it torch.txt.',
      answer: 'touch torch.txt',
      recall: false,
      check: 'file',
      command: '',
      path: '/home/pip/bag/torch.txt',
    },
    {
      id: 'where',
      label: 'Check which folder you are in',
      hint: 'You learned this in an earlier level.',
      answer: 'pwd',
      recall: true,
      check: 'ran',
      command: 'pwd',
      path: '',
    },
  ],
}
