import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file, type DirNode } from '../../shell'
import { lastLine, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// Getting Help, built to the Lesson standard (CLAUDE.md): six tasks and a
// final challenge with no hints. No comic has been supplied for this level,
// so it has no knowledge break.
//
// It teaches man, apropos (and man -k) and history, and uses --help, help and
// type, which every level has.
//
// It has no lastChecked date and cannot earn one. The manual pages and the
// --help texts of this terminal are short ones written for it, so what they
// print is not what a real system prints, and the container the checking job
// uses has no manual pages at all. What is real, and tested in man.test.ts:
// the layout of a page (NAME, SYNOPSIS, DESCRIPTION, OPTIONS), the layout of
// a line of man -k, and the messages "No manual entry for NAME", "WORD:
// nothing appropriate." and bash's "no help topics match".

const HOME = '/home/pip'
const COMMANDS = ['apropos', 'cat', 'cd', 'echo', 'history', 'ls', 'man', 'mkdir', 'pwd', 'touch']

/** Pip's home in the caves, with one hidden file for task 2. */
const caves = (): DirNode =>
  dir({
    home: dir({
      pip: dir({
        '.plan.txt': file('Read the manual first.'),
        'notes.txt': file('man NAME, or NAME --help'),
        maps: dir({ 'cave.txt': file('a map of the caves') }),
      }),
    }),
  })

/** The final challenge: a file server, and a question from a colleague. */
const FILES = 'files-01'
const fileServer = (): DirNode =>
  dir({
    home: dir({
      pip: dir({
        'report.txt': file('line one\nline two\nline three'),
      }),
    }),
  })

const first = (last: CommandResult) => wordsOf(last)[0]
/** `man NAME` that opened the page. */
const opened = (name: string) => (_shell: ShellState, last: CommandResult) =>
  ran(last, 'man') && wordsOf(last).includes(name) && !wordsOf(last).includes('-k')
/** `NAME --help`. */
const askedHelp = (name: string) => (_shell: ShellState, last: CommandResult) =>
  last.code === 0 && first(last) === name && wordsOf(last).includes('--help')
/** A search of the manual pages (man -k or apropos) that found this page. */
const searched = (page: string) => (_shell: ShellState, last: CommandResult) =>
  last.code === 0 &&
  (first(last) === 'apropos' || (first(last) === 'man' && /(^|\s)(-k|--apropos)(\s|$)/.test(last.input))) &&
  new RegExp(`^${page} \\(1\\)`, 'm').test(last.stdout)
/** The same line as typed, whatever it printed. */
const typed = (line: string) => (_shell: ShellState, last: CommandResult) => last.input.trim() === line
/** This command failed, and its error has these words. */
const refused = (name: string, words: string) => (_shell: ShellState, last: CommandResult) =>
  first(last) === name && last.code !== 0 && last.stderr.includes(words)

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(objectives: Objective[]): ChallengeTest {
  return { kind: 'challenge', seedFs: caves(), startDir: HOME, commands: COMMANDS, teaches: [], objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'The manual: man',
    pages: [
      'Nobody remembers every command and every option. People who work with Linux every day look things up all the time. What they know is where to look.\n\nThe first place is the **manual page**. Almost every command comes with one, and `man` opens it: `man ls`.',
      'Manual pages are all laid out the same way, so once you can read one, you can read them all.\n\n- NAME: the command, and one line on what it does.\n- SYNOPSIS: how to type it.\n- DESCRIPTION: what it does, in full.\n- OPTIONS: each option and what it changes.',
      'You rarely read a manual page from top to bottom. You come to it with a question, like "which option shows sizes?", find the answer and leave.\n\nThe pages in this terminal are short ones, written for it. On a real system they are longer. The next task shows how to find your way in a long one.',
    ],
    practice: practice([
      {
        id: 't1-man',
        label: 'Open the manual page of a command you know: man ls',
        hint: 'Type man, a space, then ls.',
        answer: 'man ls',
        why: 'man shows the manual page of the command you name after it.',
        check: opened('ls'),
      },
      asks('t1-name', 'Answer: what does the NAME line say?', 'Look at the line under NAME, after the hyphen.', 'man ls', {
        question: 'Under NAME, what does the page say ls does?',
        options: ['show the contents of a file', 'list what is here', 'print the current directory', 'make a directory'],
        correct: 1,
        nudge: 'The first section of the page is NAME. Read the line under it.',
        right: 'Under NAME the page says "ls - list what is here". Every manual page starts with that one line: the name, a hyphen, and what the command is for.',
      }),
      {
        id: 't1-touch',
        label: 'Now come with a question. Can touch be told not to create a file? Open its page: man touch',
        hint: 'Type man, a space, then touch.',
        answer: 'man touch',
        why: 'The OPTIONS section of a manual page lists each option of the command and what it changes.',
        check: opened('touch'),
      },
      asks('t1-option', 'Answer: which option does that?', 'Look under OPTIONS for the words "does not create".', 'man touch', {
        question: 'Which option tells touch not to create a file that does not exist?',
        options: ['-p', '-a', '-c', '-n'],
        correct: 2,
        nudge: 'Read the OPTIONS section. One line there is about files that do not exist.',
        right: 'Under OPTIONS the page lists -c, --no-create. You went in with one question, read two lines, and have the answer.',
      }),
    ]),
  },
  {
    title: 'Find a word in a long page',
    pages: [
      'A real manual page can be hundreds of lines long, so `man` shows it in a pager, one screen at a time. Four keys are all you need.\n\n- Space: the next screen.\n- A slash, a word, then Enter: jump to that word.\n- The letter n: the next place the word appears.\n- The letter q: quit, back to the prompt.',
      'Searching is what makes a long page usable. To find the option about hidden names in the page of ls, you would type /hidden and press Enter, then n until you reach the right line.\n\nBeginners often feel stuck inside a manual page: the prompt is gone, and typing does odd things. The way out is always q.',
      'This terminal prints a whole page at once, with no pager. So here you search with your eyes: scroll the terminal and look for the word.\n\nThe habit is the same. Start from a word in your question, find it in the page, and read only the lines around it.',
    ],
    practice: practice([
      {
        id: 't2-man',
        label: 'You know ls -a shows hidden names, with . and .. too. Is there an option that leaves those two out? Open the page: man ls',
        hint: 'Type man, a space, then ls.',
        answer: 'man ls',
        why: 'The page of ls lists every option it has, with one or two lines on each.',
        check: opened('ls'),
      },
      asks('t2-except', 'Answer: which option leaves out . and ..?', 'Look in the page for the word "except".', 'man ls', {
        question: 'Which option shows hidden names, except . and ..?',
        options: ['-a', '-A', '-d', '-l'],
        correct: 1,
        nudge: 'Search the OPTIONS section for the word "except". Capital and small letters are different options.',
        right: 'The page lists -A, --almost-all: hidden names, except . and .. On a real system you would have typed /except to jump there.',
      }),
      {
        id: 't2-try',
        label: 'Try the option you found: ls -A',
        hint: 'Type ls, a space, a hyphen, then a capital A.',
        answer: 'ls -A',
        why: 'With -A, ls also lists the names that start with a dot, but not . and .. themselves.',
        check: (_shell, last) => ran(last, 'ls') && /(^|\s)-\w*A/.test(last.input),
      },
      asks('t2-hidden', 'Answer: which hidden file is here?', 'Read the first name ls -A printed.', 'ls -A', {
        question: 'Which hidden file did ls -A show?',
        options: ['.notes.txt', '.maps', '.plan.txt', '.cave.txt'],
        correct: 2,
        nudge: 'A hidden name starts with a dot. There is one on the line ls printed.',
        right: 'ls -A printed .plan.txt, then maps and notes.txt, and no . or .. You found an option in the manual and used it.',
      }),
    ]),
  },
  {
    title: '--help, and how to read a usage line',
    pages: [
      'A manual page is thorough. Often you only need a reminder, and there is a faster way: put `--help` after the command, as in `mkdir --help`.\n\nIt prints a short summary straight into the terminal and stops. Nothing is made and nothing is changed.',
      'The first line of the help is the **usage line**: the shape of the command. Three signs tell you how to read it.\n\n- Square brackets mean optional: you may leave that part out.\n- Three dots mean "one or more": you may give several.\n- A word in capitals stands for something you fill in, like a name.',
      'So `mkdir [-p] NAME...` reads: the command mkdir, then -p if you want it, then one or more names of your own.\n\nThe same line is in the manual page, under SYNOPSIS. Read it first. A usage line answers "what goes where?" faster than any paragraph.\n\nAlmost every command takes `--help`. You are about to meet one that does not.',
    ],
    practice: practice([
      {
        id: 't3-touch',
        label: 'Ask touch for its short help: touch --help',
        hint: 'Type touch, a space, then two hyphens and the word help.',
        answer: 'touch --help',
        why: 'With --help a command prints a short summary of how to use it, and does nothing else.',
        check: askedHelp('touch'),
      },
      asks('t3-dots', 'Answer: how many names may touch be given?', 'Read the line that starts with Usage.', 'touch --help', {
        question: 'Read the usage line of touch. How many names does it take?',
        options: ['Exactly one', 'One or more', 'None', 'Exactly two'],
        correct: 1,
        nudge: 'Look at what comes after NAME on the usage line, and what that sign means.',
        right: 'The usage line is "touch NAME...". The three dots mean one or more, so touch a.txt b.txt makes two files.',
      }),
      {
        id: 't3-cd',
        label: 'Now the help of cd: cd --help',
        hint: 'Type cd, a space, then --help.',
        answer: 'cd --help',
        why: 'The first line of the help is the usage line, which shows what may follow the command.',
        check: askedHelp('cd'),
      },
      asks('t3-brackets', 'Answer: what may you leave out?', 'Look at what is inside the square brackets on the usage line.', 'cd --help', {
        question: 'According to its usage line, which part of a cd command is optional?',
        options: ['The word cd', 'The path', 'Nothing: everything is needed', 'The option --help'],
        correct: 1,
        nudge: 'Find the square brackets on the line that starts with Usage.',
        right: 'The usage line is "cd [path]". The path is in square brackets, so it is optional: cd alone is a complete command, and it takes you home.',
      }),
      {
        id: 't3-echo',
        label: 'One command does not play along. See what happens: echo --help',
        hint: 'Type echo, a space, then --help.',
        answer: 'echo --help',
        why: 'echo prints its words, whatever they are, so it prints --help in place of a help text.',
        check: typed('echo --help'),
      },
    ]),
  },
  {
    title: 'Built into the shell: type and help',
    pages: [
      'Most commands are programs: files on the disk, like /usr/bin/ls. A few are built into the shell itself, because they change the shell. `cd` is one: it changes the folder your shell is in.\n\nA command that lives only inside the shell has no manual page of its own. Ask for one, and `man` says "No manual entry".',
      '`type` tells you which kind a command is. `type ls` answers with the path of a program file. `type cd` says: a shell builtin.\n\nFor a builtin, the shell has help of its own: `help cd`.',
      'It works the other way round too. `help` only knows the commands of the shell, so `help ls` fails, and its error points you back to the manual.\n\nWhen one kind of help has nothing, try the other. This is not a detail for experts: `cd` and `history` are builtins, and you use them every day.',
    ],
    practice: practice([
      {
        id: 't4-nopage',
        label: 'Ask for a page that does not exist, on purpose: man cd',
        hint: 'Type man, a space, then cd. Then read the answer.',
        answer: 'man cd',
        why: 'cd is built into the shell, so there is no manual page with its name.',
        mistake: true,
        check: refused('man', 'No manual entry for cd'),
      },
      {
        id: 't4-type',
        label: 'Find out what kind of command cd is: type cd',
        hint: 'Type the word type, a space, then cd.',
        answer: 'type cd',
        why: 'type says whether a name is a command built into the shell or a program file.',
        check: (_shell, last) => first(last) === 'type' && wordsOf(last).includes('cd') && last.code === 0,
      },
      {
        id: 't4-help',
        label: 'So ask the shell itself: help cd',
        hint: 'Type help, a space, then cd.',
        answer: 'help cd',
        why: 'help NAME shows the help text of a command that is built into the shell.',
        check: (_shell, last) => first(last) === 'help' && wordsOf(last)[1] === 'cd' && last.code === 0,
      },
      {
        id: 't4-wrong',
        label: 'Now the other mistake, on purpose. ls is not part of the shell: help ls',
        hint: 'Type help, a space, then ls. Then read the error.',
        answer: 'help ls',
        why: 'help only knows the commands of the shell, and ls is a program of its own.',
        mistake: true,
        check: refused('help', 'no help topics match'),
      },
      asks('t4-kind', 'Answer: what kind of command is ls?', 'Ask type about ls.', 'type ls', {
        question: 'What does type say about ls?',
        options: ['ls is a shell builtin', 'ls is /usr/bin/ls', 'ls is a manual page', 'ls: not found'],
        correct: 1,
        nudge: 'Use the command that says what kind a name is, with ls after it.',
        right: 'type printed "ls is /usr/bin/ls": a program file. That is why man ls and ls --help work, and help ls does not.',
      }),
    ]),
  },
  {
    title: 'Find the command: man -k and apropos',
    pages: [
      'All of this needs the name of the command. What if you only know what you want to do?\n\nEvery manual page has a one-line description, the line under NAME. `man -k` searches all of those lines for a word and lists every page that has it: `man -k copy`.',
      'Each line of the answer has three parts: the name of the page, a number in brackets, and the description.\n\nThe number is the section of the manual. Section 1 holds the commands you type, and that is the one you want.\n\n`apropos` is the same search under a name of its own: `apropos copy`.',
      'When no page matches, the answer is "nothing appropriate". Try another word for the same idea. The manual uses the formal words: "remove" where you might say delete, "directory" where you might say folder.\n\nOn a server you have never seen, this is how you find the tool for a job without leaving the terminal.',
    ],
    practice: practice([
      {
        id: 't5-copy',
        label: 'You want to copy a file, and do not know the command. Search for the word: man -k copy',
        hint: 'Type man, a space, -k, a space, then copy.',
        answer: 'man -k copy',
        why: 'man -k lists every manual page whose name or one-line description has the word.',
        check: searched('cp'),
      },
      asks('t5-cp', 'Answer: which command copies files?', 'The name of the page is the first word of the line.', 'man -k copy', {
        question: 'Which command did the search find for copying?',
        options: ['copy', 'cp', 'mv', 'cat'],
        correct: 1,
        nudge: 'The search printed one line. Its first word is the name of the command.',
        right: 'The search printed "cp (1) - copy files and directories". You have never used cp, and you found it from one word.',
      }),
      {
        id: 't5-nothing',
        label: 'Now search for an everyday word, on purpose: man -k delete',
        hint: 'Type man, a space, -k, a space, then delete. Then read the answer.',
        answer: 'man -k delete',
        why: 'No page has the word delete in its name or description, so the search finds nothing.',
        mistake: true,
        check: (_shell, last) => last.code !== 0 && last.stderr.includes('nothing appropriate'),
      },
      {
        id: 't5-remove',
        label: 'Try the formal word for the same idea, with the other name of the search: apropos remove',
        hint: 'Type apropos, a space, then remove.',
        answer: 'apropos remove',
        why: 'apropos is the same search as man -k, and the manual says remove where everyday speech says delete.',
        check: searched('rm'),
      },
      asks('t5-rmdir', 'Answer: which one is only for empty directories?', 'Read the description on each of the two lines.', 'apropos remove', {
        question: 'The search found two commands. Which one removes only empty directories?',
        options: ['rm', 'rmdir', 'remove', 'mkdir'],
        correct: 1,
        nudge: 'Two lines were printed. Read what comes after the hyphen on each.',
        right: 'The line for rmdir says "remove empty directories", and the one for rm says "remove files or directories". Two tools, and the descriptions tell them apart.',
      }),
    ]),
  },
  {
    title: 'Your own history',
    pages: [
      'The last helper is your own past. The shell remembers every line you type, and `history` prints them as a numbered list, oldest first.\n\nWhen you solved something ten minutes ago and cannot recall the exact line, it is in there.',
      'For the most recent lines there is a faster way: the Up arrow. Each press goes one line further back, and the Down arrow comes forward again. Press Enter to run the line, or change it first.\n\nOn a phone, use the two arrow buttons beside the input.',
      'People at work lean on this all day. A long command is typed once, then brought back with the Up arrow and adjusted.\n\nOne caution for later: history keeps everything you type. So never type a password as part of a command line.',
    ],
    practice: practice([
      {
        id: 't6-echo',
        label: 'Type a line worth remembering: echo remember me',
        hint: 'Type echo, a space, then remember me.',
        answer: 'echo remember me',
        why: 'echo prints its words, and the shell adds the line you typed to its history.',
        check: typed('echo remember me'),
      },
      {
        id: 't6-history',
        label: 'List the lines you have typed: history',
        predict: {
          prompt: 'What do you think the last line of the list will be?',
          options: ['The first line you typed', 'A blank line', 'The history line itself'],
          correct: 2,
          proof: (_shell, last) => lastLine(last),
          explain: 'The list is in order, each line with its number. The line you just ran is already on it, at the end.',
        },
        hint: 'Type history and press Enter.',
        answer: 'history',
        why: 'The shell remembers the lines you have run, and history prints them as a numbered list.',
        check: (_shell, last) => ran(last, 'history'),
      },
      asks('t6-number', 'Answer: what is in front of each line?', 'Look at the start of every line of the list.', 'history', {
        question: 'What does history put in front of each line?',
        options: ['The time it was typed', 'A number', 'The folder it was typed in', 'Nothing'],
        correct: 1,
        nudge: 'Every line of the list starts the same way. Look at the left edge.',
        right: 'Each line starts with a number: history counts your lines from the first one you typed.',
      }),
      {
        id: 't6-again',
        label: 'Bring the echo line back with the Up arrow, and run it again',
        hint: 'Press the Up arrow until the echo line is in the input, then press Enter.',
        answer: 'echo remember me',
        why: 'The Up arrow puts an earlier line back in the input, ready to run again.',
        check: (shell, last) =>
          last.input.trim() === 'echo remember me' && shell.history.filter((line) => line.trim() === 'echo remember me').length >= 2,
      },
    ]),
  },
]

export const gettingHelp: Level = {
  id: 'w2-l5-getting-help',
  world: 2,
  level: 5,
  title: 'Getting Help',
  blurb: 'You never have to memorise it all: man, --help, man -k and history.',
  xp: 40,
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    '`man NAME` opens the manual page of a command. On a real system, a slash and a word searches the page, and q quits.',
    '`--help` after a command prints a short summary. In its usage line, brackets mean optional and three dots mean one or more.',
    'A command built into the shell, like `cd`, has no manual page: use `help cd`.',
    '`man -k WORD` and `apropos WORD` find a command from a word, and `history` lists what you typed.',
  ],
  sources: [
    { title: 'man(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/man.1.html' },
    { title: 'apropos(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/apropos.1.html' },
    { title: 'less(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/less.1.html' },
    { title: 'Common options (--help), GNU Coreutils manual, gnu.org', url: 'https://www.gnu.org/software/coreutils/manual/html_node/Common-options.html' },
    { title: 'Bash builtin commands (help, type), Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html' },
    { title: 'Bash history builtins, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Bash-History-Builtins.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: fileServer(),
    startDir: HOME,
    host: FILES,
    commands: COMMANDS,
    teaches: ['apropos', 'history', 'man'],
    noHints: true,
    objectives: [
      {
        id: 'final-search',
        label: 'On the server files-01, a colleague asks which command shows the first lines of a file. Search the manual pages for the word first',
        hint: '',
        answer: 'man -k first',
        why: 'man -k searches the names and one-line descriptions of all the manual pages for the word.',
        check: searched('head'),
      },
      asks('final-found', 'Answer: which command is it?', '', 'man -k first', {
        question: 'Which command did the search find?',
        options: ['first', 'tail', 'head', 'cat'],
        correct: 2,
        nudge: '',
        right: 'The search printed "head (1) - show the first lines of a file".',
      }),
      {
        id: 'final-page',
        label: 'Open the manual page of that command',
        hint: '',
        answer: 'man head',
        why: 'man shows the page of the command you name after it.',
        check: opened('head'),
      },
      asks('final-option', 'Answer: which option sets the number of lines?', '', 'man head', {
        question: 'Which option tells it how many lines to print?',
        options: ['-q', '-n', '-v', '-k'],
        correct: 1,
        nudge: '',
        right: 'Under OPTIONS the page lists -n N, --lines=N: the first N lines instead of 10.',
      }),
      {
        id: 'final-builtin',
        label: 'Find out what kind of command pwd is',
        hint: '',
        answer: 'type pwd',
        why: 'type says whether a name is built into the shell or a program file.',
        check: (_shell, last) => first(last) === 'type' && wordsOf(last).includes('pwd') && last.code === 0,
      },
      asks('final-kind', 'Answer: what kind is it?', '', 'type pwd', {
        question: 'What kind of command is pwd?',
        options: ['A shell builtin', 'A program file and nothing else', 'A manual page', 'It does not exist'],
        correct: 0,
        nudge: '',
        right: 'type printed "pwd is a shell builtin".',
      }),
      {
        id: 'final-help',
        label: 'Show the help that the shell itself has for pwd',
        hint: '',
        answer: 'help pwd',
        why: 'help NAME shows the help of a command that is built into the shell.',
        check: (_shell, last) => first(last) === 'help' && wordsOf(last)[1] === 'pwd' && last.code === 0,
      },
      {
        id: 'final-history',
        label: 'Finish by listing every line you typed on this server',
        hint: '',
        answer: 'history',
        why: 'history prints the lines you have run, each with its number.',
        check: (_shell, last) => ran(last, 'history'),
      },
    ],
  },
}
