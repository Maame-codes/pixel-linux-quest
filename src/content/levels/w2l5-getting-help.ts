import { lastLine } from '../checks'
import { dir, file } from '../../shell'
import type { Level } from '../types'

const seedFs = dir({
  home: dir({
    pip: dir({ 'cheatsheet.txt': file('man COMMAND, or COMMAND --help') }),
  }),
})

export const gettingHelp: Level = {
  id: 'w2-l5-getting-help',
  world: 2,
  level: 5,
  title: 'Getting Help',
  blurb: 'You never have to memorise it all: man, --help and history.',
  xp: 40,
  lessonPages: [
    'Nobody remembers every command. Linux has help built in. `man COMMAND` opens the **manual page**: what a command does and how to use it. (Try `man ls`.)',
    'For a quick reminder, add `--help` to most commands, like `ls --help`. It prints a short usage summary without opening the full manual.',
    'Typed a long command already? `history` lists the commands you have run this session. You can also press the **Up arrow** in the terminal to bring back the previous one.',
  ],
  recap: [
    '`man COMMAND` opens the manual page for a command.',
    'Adding `--help` to most commands prints a short summary.',
    '`history` lists the commands you have run, and the **Up arrow** brings back the last one.',
  ],
  sources: [
    { title: 'man(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/man.1.html' },
    { title: 'Common options (--help), GNU Coreutils manual, gnu.org', url: 'https://www.gnu.org/software/coreutils/manual/html_node/Common-options.html' },
    { title: 'Bash history builtins, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Bash-History-Builtins.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs,
    startDir: '/home/pip',
    commands: ['man', 'ls', 'pwd', 'echo', 'history'],
    objectives: [
      {
        id: 'man',
        label: 'Read the manual for ls with man ls',
        hint: 'Type man ls to open the manual page for ls.',
        answer: 'man ls',
        why: 'man opens the manual page of the command you name after it.',
        check: (_s, last) => {
          const p = last.input.trim().split(/\s+/)
          return p[0] === 'man' && p[1] === 'ls' && last.code === 0
        },
      },
      {
        id: 'help',
        label: 'Get a quick usage summary with --help',
        hint: 'Add --help to a command, for example: ls --help',
        answer: 'ls --help',
        why: 'Most commands print a short summary of their usage and options when you add --help.',
        check: (_s, last) => last.input.trim().split(/\s+/).includes('--help') && last.code === 0,
      },
      {
        id: 'history',
        label: 'List the commands you have typed with history',
        predict: {
          prompt: 'What do you think the last line of the history list will be?',
          options: ['The first command you typed', 'A blank line', 'The history command itself'],
          correct: 2,
          proof: (_s, last) => lastLine(last),
          explain: 'history lists your commands in order, each with a number. The one you just ran is already on the list, at the end.',
        },
        hint: 'Type history to see everything you have run so far.',
        answer: 'history',
        why: 'The shell remembers the commands you have run, and history prints them as a numbered list.',
        check: (_s, last) => last.input.trim() === 'history' && last.code === 0,
      },
    ],
  },
}
