import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file, type DirNode } from '../../shell'
import { firstLine, namedPath, operandsOf, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// First Commands, built to the Lesson standard (CLAUDE.md): five tasks and a
// final challenge with no hints. No comic has been supplied for this level,
// so it has no knowledge break.
//
// It teaches the five commands the rest of the course builds on: `whoami`,
// `pwd`, `ls`, `cat` and `echo`. Tasks 1 to 4 are at the mouth of the caves.
// Task 5 and the final challenge are on servers someone else set up, where
// the learner starts outside the home folder.
//
// Listings are kept short on purpose. On a real terminal `ls` lays names out
// in columns and uses a Tab where a column ends on a tab stop; the site's
// shell prints one row with two spaces. For the names in this level the two
// are the same, and `lessonStandard.test.ts` checks that they stay so.
//
// `ls -la` is never run in the home folder itself: its line for `..` would be
// /home, which on a real Ubuntu holds other users' folders too, so its link
// count would differ from the seed's. It is run in gear and two folders deep
// under /srv, where the folder above is one the seed made. Names that `ls`
// prints are in small letters: the checking job's locale sorts capitals
// first, and the site sorts them in with the rest.

const HOME = '/home/pip'
const COMMANDS = ['cat', 'echo', 'ls', 'pwd', 'whoami']

/** The mouth of the caves: the learner's home folder for tasks 1 to 4. */
const caves = (): DirNode =>
  dir({
    home: dir({
      pip: dir({
        '.notes.txt': file('Hidden names start with a dot.'),
        'island-map.txt': file('The treasure is under the third stalagmite.'),
        'welcome.txt': file('Welcome to the Command Caves!'),
        gear: dir({
          '.matches.txt': file('dry matches, kept out of sight'),
          'rope.txt': file('ten metres of rope'),
          'torch.txt': file('a trusty torch'),
        }),
      }),
    }),
  })

/** Task 5: the web shop's folder on a server, as a colleague left it. */
const WEB = 'web-01'
const SHOP = '/srv/www/shop'
const webServer = (): DirNode =>
  dir({
    home: dir({ pip: dir({}) }),
    srv: dir({
      www: dir({
        shop: dir({
          '.deploy-info': file('Version 4.2, deployed on 2026-12-01.'),
          'readme.txt': file('This is the web shop. Its pages are in site. Do not edit them by hand: every change goes through a deploy.'),
          logs: dir({ 'shop.log': file('2026-12-01 09:14 shop started') }),
          site: dir({ 'index.html': file('<h1>The shop</h1>') }),
        }),
      }),
    }),
  })

/** The final challenge: the backups folder of a database server. */
const DB = 'db-01'
const BACKUPS = '/srv/db/backups'
const dbServer = (): DirNode =>
  dir({
    home: dir({ pip: dir({}) }),
    srv: dir({
      db: dir({
        backups: dir({
          '.last-run': file('Last backup: 2026-12-10 at 02:00. Status: ok.'),
          'readme.txt': file('Nightly backups of the shop database. One file for each night, in the folder nightly.'),
          nightly: dir({
            'mon.sql': file('-- backup of Monday night'),
            'tue.sql': file('-- backup of Tuesday night'),
            'wed.sql': file('-- backup of Wednesday night'),
          }),
        }),
      }),
    }),
  })

/** The letters of the options typed: "la" for -la, -al or -l -a. */
const flagsOf = (last: CommandResult) =>
  wordsOf(last)
    .slice(1)
    .filter((w) => /^-[A-Za-z]+$/.test(w))
    .join('')
    .replace(/-/g, '')

/** This command alone, with nothing after it. */
const alone = (name: string) => (_shell: ShellState, last: CommandResult) => ran(last, name) && wordsOf(last).length === 1
/** ls with exactly these option letters (in any order), on the folder it is in or on `path`. */
const lists =
  (letters: string, path?: string) =>
  (shell: ShellState, last: CommandResult): boolean => {
    if (!ran(last, 'ls')) return false
    const flags = flagsOf(last)
    if (flags.length !== letters.length || ![...letters].every((l) => flags.includes(l))) return false
    return path === undefined ? operandsOf(last).length === 0 : namedPath(last, shell, path)
  }
const reads = (path: string) => (shell: ShellState, last: CommandResult) => ran(last, 'cat') && namedPath(last, shell, path)
/** This exact word, which bash did not find. */
const notFound = (word: string) => (_shell: ShellState, last: CommandResult) =>
  wordsOf(last)[0] === word && last.code === 127 && last.stderr.includes('command not found')

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(seedFs: DirNode, objectives: Objective[], where: { host?: string; startDir?: string } = {}): ChallengeTest {
  return {
    kind: 'challenge',
    seedFs,
    startDir: where.startDir ?? HOME,
    commands: COMMANDS,
    teaches: [],
    ...(where.host ? { host: where.host } : {}),
    objectives,
  }
}

const tasks: LessonTask[] = [
  {
    title: 'The prompt, and your first two commands',
    pages: [
      'The terminal is waiting for you. The line it shows is the **prompt**, and it already tells you three things:\n\npip@island:~$\n\nBefore the @ is your **user** name. After it comes the name of the machine. After the colon is the folder you are in, and the $ means: ready, type something.',
      'A **command** is a word you type after the prompt. Press Enter, and the machine runs it, prints an answer and shows the prompt again.\n\nTwo commands ask in full what the prompt says in short:\n\n- `whoami` prints your user name.\n- `pwd` prints the folder you are in. The letters stand for "print working directory".',
      'Why type them, if the prompt says it already? Because prompts differ from machine to machine, and some show almost nothing.\n\nOn a server you did not set up, these two come first: which user am I, and where am I? Everything you do next depends on the answers.',
    ],
    practice: practice(caves(), [
      {
        id: 't1-who',
        label: 'Ask the machine which user you are: whoami',
        hint: 'Type whoami as one word, in small letters, and press Enter.',
        answer: 'whoami',
        why: 'whoami prints the name of the user you are logged in as.',
        check: alone('whoami'),
      },
      {
        id: 't1-where',
        label: 'Ask which folder you are in: pwd',
        hint: 'Type the three letters pwd and press Enter.',
        answer: 'pwd',
        why: 'pwd prints the full path of the folder you are in right now.',
        check: alone('pwd'),
      },
      asks('t1-path', 'Answer: what did pwd print?', 'Read the line under your pwd.', 'pwd', {
        question: 'Which folder did pwd print?',
        options: ['~', '/home/pip', '/pip/home', 'island'],
        correct: 1,
        nudge: 'The answer is the whole line pwd printed. It starts with a slash.',
        right: 'pwd printed /home/pip, your home folder. The prompt shows the same place in short: the sign ~ stands for your home.',
      }),
    ]),
  },
  {
    title: 'Look around: ls, and arguments',
    pages: [
      '`ls` lists what is in the folder you are in: files and folders, by name. You will type it more than any other command.\n\nOn its own, `ls` looks here. But a command can be told what to work on. That extra word is an **argument**. It comes after the command, with a space between.',
      'So `ls gear` lists the folder called gear, without going there. One command, one argument.\n\n`cat` needs an argument to be useful: `cat welcome.txt` prints the file welcome.txt.\n\nThe space matters. It is how the machine tells where the command ends and the argument starts.',
      '`echo` shows this best. It prints its arguments back to you and does nothing more: `echo hello caves` has two arguments, and prints them both.\n\nIt looks pointless today. Later you will use it to see what a command really receives, and to put text into files.',
    ],
    practice: practice(caves(), [
      {
        id: 't2-ls',
        label: 'List what is in this folder: ls',
        hint: 'Type the two letters ls and press Enter.',
        answer: 'ls',
        why: 'With nothing after it, ls lists the folder you are in.',
        check: lists(''),
      },
      {
        id: 't2-gear',
        label: 'Give ls an argument. List the folder gear from here: ls gear',
        predict: {
          prompt: 'You are about to give ls the name of a folder. What do you think will happen?',
          options: ['Move you into the gear folder', 'Print the text of a file called gear', 'List what is inside gear, and leave you where you are'],
          correct: 2,
          proof: (_shell, last) => firstLine(last),
          explain: 'With a folder as its argument, ls lists that folder. You did not move: the prompt still ends in ~.',
        },
        hint: 'Type ls, a space, then gear.',
        answer: 'ls gear',
        why: 'The argument gear tells ls which folder to list, so you see inside it without moving.',
        check: lists('', `${HOME}/gear`),
      },
      asks('t2-inside', 'Answer: what is in the gear folder?', 'Read the line under ls gear.', 'ls gear', {
        question: 'Which two files are in the gear folder?',
        options: ['map.txt and torch.txt', 'rope.txt and torch.txt', 'rope.txt and welcome.txt', 'lamp.txt and rope.txt'],
        correct: 1,
        nudge: 'Look at the last line on the screen, not at the first ls.',
        right: 'ls gear printed rope.txt and torch.txt. You are still in your home folder: the argument sent ls to look, not you.',
      }),
      {
        id: 't2-cat',
        label: 'Print the map: cat island-map.txt',
        hint: 'Type cat, a space, then island-map.txt with the dash and the dot.',
        answer: 'cat island-map.txt',
        why: 'cat prints the file whose name you give it as an argument.',
        check: reads(`${HOME}/island-map.txt`),
      },
      asks('t2-treasure', 'Answer: where is the treasure?', 'The map says it in one sentence.', 'cat island-map.txt', {
        question: 'Where does the map say the treasure is?',
        options: ['Behind the waterfall', 'In the gear folder', 'Under the third stalagmite', 'At the bottom of the lake'],
        correct: 2,
        nudge: 'Read the sentence cat printed.',
        right: 'The file says: The treasure is under the third stalagmite. cat printed the file you named, and only that one.',
      }),
      {
        id: 't2-echo',
        label: 'Give echo two arguments: echo hello caves',
        hint: 'Type echo, a space, hello, a space, caves.',
        answer: 'echo hello caves',
        why: 'echo prints its arguments back, so you see exactly what the command received.',
        check: (_shell, last) => ran(last, 'echo') && wordsOf(last).length === 3,
      },
    ]),
  },
  {
    title: 'Options: ls -l, ls -a and ls -la',
    pages: [
      'An **option** changes how a command works. It is a dash and a letter, after the command: `ls -l`.\n\n`-l` is for long. Each name gets a line of its own, with details. Read two of them today. The first letter of the line is d for a folder (a directory) and a dash for a file. The number before the date is the size in bytes.',
      'Some names start with a dot. Those are **hidden**: plain `ls` leaves them out. Programs keep their settings in files like that.\n\n`ls -a` shows all names, the hidden ones too. Two odd entries appear with them. One dot is this folder itself, and two dots is the folder above it.',
      'Options can be bunched behind one dash: `ls -la` is the same as `ls -l -a`. It gives the long list with the hidden names.\n\nThese four you will type every day: `ls`, `ls -l`, `ls -a` and `ls -la`. An option and an argument go together too, option first: `ls -la gear`.',
    ],
    practice: practice(caves(), [
      {
        id: 't3-long',
        label: 'Ask for the long list: ls -l',
        hint: 'Type ls, a space, a dash and a small l (the letter, not the digit one).',
        answer: 'ls -l',
        why: 'The option -l makes ls print one line for each name, with its details.',
        check: lists('l'),
      },
      asks('t3-folder', 'Answer: which name is a folder?', 'Look at the first letter of each line.', 'ls -l', {
        question: 'Which of the three names is a folder?',
        options: ['gear', 'island-map.txt', 'welcome.txt'],
        correct: 0,
        nudge: 'One line starts with the letter d. Read the name at the end of that line.',
        right: 'The line of gear starts with d, for directory. The other two lines start with a dash: they are files.',
      }),
      {
        id: 't3-all',
        label: 'Show the hidden names too: ls -a',
        hint: 'Type ls, a space, a dash and a small a.',
        answer: 'ls -a',
        why: 'The option -a makes ls show all names, also the ones that start with a dot.',
        check: lists('a'),
      },
      asks('t3-hidden', 'Answer: which file was hidden?', 'Look for a name that starts with a dot and has letters after it.', 'ls -a', {
        question: 'Which hidden file is in this folder?',
        options: ['.torch.txt', '.treasure.txt', '.notes.txt', '.welcome.txt'],
        correct: 2,
        nudge: 'Skip the single dot and the two dots. The next name is the one.',
        right: 'ls -a printed .notes.txt, which plain ls left out. The single dot and the two dots before it are this folder and the one above.',
      }),
      {
        id: 't3-both',
        label: 'Bunch the two options, and add an argument: ls -la gear',
        hint: 'Type ls, a space, a dash, then l and a with nothing between them, a space, then gear.',
        answer: 'ls -la gear',
        why: 'Options can share one dash, so -la gives the long list of gear with its hidden names in it.',
        check: lists('la', `${HOME}/gear`),
      },
    ]),
  },
  {
    title: 'When the terminal says no',
    pages: [
      'Everyone mistypes. The terminal answers with one short line, and that line tells you what to fix.\n\nLinux tells capital and small letters apart. `ls` is a command. `LS` is not, so the shell (its name is bash) answers "command not found". Nothing broke. Type it again in small letters.',
      'The second classic is the missing space. `ls-l` is not ls with an option. Without the space it is one long word, and no command has that name. The answer is the same: command not found.\n\nThe space is what separates a command from its options and its arguments.',
      'Read who is speaking. A line that starts with bash means the shell could not find the command at all. A line that starts with ls means ls did run, and did not like what you gave it. A name that is not there gets "No such file or directory".\n\nThe up arrow brings your last line back, so you can fix it without typing it all again.',
    ],
    practice: practice(caves(), [
      {
        id: 't4-case',
        label: 'Make the first mistake on purpose. Type ls in capitals: LS',
        hint: 'Hold Shift and type LS, then press Enter and read the red line.',
        answer: 'LS',
        why: 'Linux tells capital and small letters apart, so LS is an unknown word to bash.',
        mistake: true,
        check: notFound('LS'),
      },
      {
        id: 't4-space',
        label: 'Now the second one. Leave out the space: ls-l',
        hint: 'Type ls, a dash and a small l with no space anywhere.',
        answer: 'ls-l',
        why: 'Without the space, ls-l is one word, and there is no command with that name.',
        mistake: true,
        check: notFound('ls-l'),
      },
      {
        id: 't4-name',
        label: 'A third one: a capital letter in a name. Type: ls -l Gear',
        hint: 'Type ls -l, a space, then Gear with a capital G.',
        answer: 'ls -l Gear',
        why: 'The folder is called gear, in small letters, so ls finds nothing called Gear.',
        mistake: true,
        check: (_shell, last) => wordsOf(last)[0] === 'ls' && last.code !== 0 && last.stderr.includes("cannot access 'Gear'"),
      },
      {
        id: 't4-fix',
        label: 'Now get it right. The long list of the folder gear: ls -l gear',
        hint: 'Press the up arrow to bring the line back, change the G to a small g, and press Enter.',
        answer: 'ls -l gear',
        why: 'Small letters, a space before the option and a space before the argument: now every word is one the machine knows.',
        check: lists('l', `${HOME}/gear`),
      },
      asks('t4-size', 'Answer: how big is rope.txt?', 'The size is the number just before the date.', 'ls -l gear', {
        question: 'The command worked this time. How many bytes is rope.txt?',
        options: ['1', '15', '19', '4096'],
        correct: 2,
        nudge: 'Find the line that ends in rope.txt, and read the number before the date.',
        right: 'The line of rope.txt has 19 before the date: the file is 19 bytes long. Three errors, and each one told you what to fix.',
      }),
    ]),
  },
  {
    title: 'Your first minute on a server',
    pages: [
      'At work the machine is rarely yours. You log in to a server that a colleague set up, and the prompt drops you somewhere you have never been.\n\nThe first minute is always the same three questions: who am I here, where am I, and what is around me?',
      'You have a command for each one:\n\n- `whoami`, because your user decides what you may touch.\n- `pwd`, because you do not always start in your home folder.\n- `ls -la`, because the interesting files are often hidden.\n\nNone of them changes anything. Looking is always safe.',
      'Then read before you act. A file called readme is a note left for whoever comes next, and that is you. `cat` prints it.\n\nThis task is on the web shop\'s server, web-01. Watch the prompt: you start in the shop\'s folder, not at home.',
    ],
    practice: practice(
      webServer(),
      [
        {
          id: 't5-who',
          label: 'First question on a new server: which user are you?',
          hint: 'It is the first command of this level: whoami.',
          answer: 'whoami',
          why: 'whoami prints the user you are logged in as, which decides what you may read and change.',
          check: alone('whoami'),
        },
        {
          id: 't5-where',
          label: 'Second question: which folder are you in?',
          hint: 'Three letters, for "print working directory": pwd.',
          answer: 'pwd',
          why: 'pwd prints the full path of the folder you are in, which here is not your home.',
          check: alone('pwd'),
        },
        asks('t5-path', 'Answer: where did you land?', 'Read the line under pwd.', 'pwd', {
          question: 'Which folder did the server put you in?',
          options: ['/home/pip', '/srv/www/shop', '/var/log', '/shop'],
          correct: 1,
          nudge: 'This time the prompt shows the full path too. pwd printed the same one.',
          right: 'pwd printed /srv/www/shop. You are not at home: on servers, the files of a site often live under /srv.',
        }),
        {
          id: 't5-around',
          label: 'Third question: what is around you? Use the long list with the hidden names',
          hint: 'ls with the two options bunched: ls -la.',
          answer: 'ls -la',
          why: 'ls -la lists every name in the folder, hidden ones too, with the details of each.',
          check: lists('la'),
        },
        asks('t5-hidden', 'Answer: which file is hidden here?', 'Look for a name that starts with a dot and has letters after it.', 'ls -la', {
          question: 'Which hidden file did the long list show?',
          options: ['.shop', '.deploy-info', '.readme.txt', '.logs'],
          correct: 1,
          nudge: 'Read the names at the ends of the lines. Skip the single dot and the two dots.',
          right: 'The list has .deploy-info, which plain ls would have left out. Hidden files often say how a server was set up.',
        }),
        {
          id: 't5-readme',
          label: 'Read the note your colleague left: cat readme.txt',
          hint: 'Type cat, a space, then readme.txt.',
          answer: 'cat readme.txt',
          why: 'cat prints the file readme.txt, the note left for the next person.',
          check: reads(`${SHOP}/readme.txt`),
        },
      ],
      { host: WEB, startDir: SHOP },
    ),
  },
]

export const firstCommands: Level = {
  id: 'w2-l1-first-commands',
  world: 2,
  level: 1,
  title: 'First Commands',
  blurb: 'Meet pwd, whoami and ls, your first three commands.',
  xp: 40,
  lastChecked: '2026-12-12',
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    'The prompt shows your user, the machine and the folder. `whoami` and `pwd` print the user and the folder in full.',
    'A command line is a command, then its options, then its arguments, with a space between each: `ls -l gear`.',
    '`ls -l` is the long list, `ls -a` shows the hidden names too, and `ls -la` does both.',
    '"command not found" means the shell did not know the word. Check for capital letters and for a missing space.',
  ],
  sources: [
    { title: 'whoami(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/whoami.1.html' },
    { title: 'pwd(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/pwd.1.html' },
    { title: 'ls(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/ls.1.html' },
    { title: 'cat(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/cat.1.html' },
    { title: 'echo(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/echo.1.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: dbServer(),
    startDir: BACKUPS,
    host: DB,
    commands: COMMANDS,
    noHints: true,
    objectives: [
      {
        id: 'final-who',
        label: 'You have just logged in to the database server db-01. Find out which user you are',
        hint: '',
        answer: 'whoami',
        why: 'whoami prints the user you are logged in as.',
        check: alone('whoami'),
      },
      {
        id: 'final-where',
        label: 'Print the folder you are in',
        hint: '',
        answer: 'pwd',
        why: 'pwd prints the full path of the folder you are in.',
        check: alone('pwd'),
      },
      asks('final-path', 'Answer: where are you?', '', 'pwd', {
        question: 'Which folder did the server put you in?',
        options: ['/home/pip', '/srv/www/shop', '/srv/db/backups', '/backups'],
        correct: 2,
        nudge: '',
        right: 'pwd printed /srv/db/backups: you are in the folder where this server keeps its backups.',
      }),
      {
        id: 'final-around',
        label: 'List everything in this folder in the long form, with the hidden names',
        hint: '',
        answer: 'ls -la',
        why: 'ls -la is the long list with the hidden names in it.',
        check: lists('la'),
      },
      asks('final-hidden', 'Answer: which file is hidden?', '', 'ls -la', {
        question: 'Which hidden file is in this folder?',
        options: ['.backup', '.nightly', '.last-run', '.readme.txt'],
        correct: 2,
        nudge: '',
        right: 'The long list has .last-run, a name that starts with a dot.',
      }),
      {
        id: 'final-read',
        label: 'Print that hidden file',
        hint: '',
        answer: 'cat .last-run',
        why: 'cat prints a hidden file like any other: the dot is part of its name.',
        check: reads(`${BACKUPS}/.last-run`),
      },
      asks('final-when', 'Answer: did the last backup work?', '', 'cat .last-run', {
        question: 'What does the file say about the last backup?',
        options: [
          'It ran on 2026-12-10 at 02:00, and its status is ok',
          'It ran on 2026-12-01, and it failed',
          'It has never run',
          'It is running right now',
        ],
        correct: 0,
        nudge: '',
        right: 'The file says: Last backup: 2026-12-10 at 02:00. Status: ok. One hidden file answered the question nobody had written down.',
      }),
      {
        id: 'final-nightly',
        label: 'List what is in the folder nightly, without the details and without going there',
        hint: '',
        answer: 'ls nightly',
        why: 'With the folder as its argument, ls lists nightly from where you are.',
        check: lists('', `${BACKUPS}/nightly`),
      },
      asks('final-count', 'Answer: how many nights are saved?', '', 'ls nightly', {
        question: 'How many backup files are in nightly?',
        options: ['1', '2', '3', '7'],
        correct: 2,
        nudge: '',
        right: 'ls nightly printed mon.sql, tue.sql and wed.sql: three nights of backups.',
      }),
    ],
  },
}
