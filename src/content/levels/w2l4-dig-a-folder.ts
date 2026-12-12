import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file, getNode, isDir, isFile, type DirNode } from '../../shell'
import { namedPath, promptLine, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// Dig a Folder, built to the Lesson standard (CLAUDE.md): five tasks and a
// final challenge with no hints. No comic has been supplied for this level,
// so it has no knowledge break.
//
// It teaches mkdir and touch: making a directory and an empty file, the two
// errors a beginner meets (File exists, No such file or directory), mkdir -p,
// and names with a space in them.
//
// Three rules keep it the same on a real terminal (see First Commands): no
// plain `ls` has a column that ends on a tab stop, no listed name has a
// capital letter, and `ls -l` is never run after something was made, because
// its time would be the minute the command ran.

const HOME = '/home/pip'
const COMMANDS = ['cat', 'cd', 'echo', 'ls', 'mkdir', 'pwd', 'touch', 'whoami']

const NOTE = 'Find the treasure. Bring snacks.'

/** Pip's home in the caves. Each task adds what the task before it made. */
const caves = (extra: Record<string, DirNode> = {}): DirNode =>
  dir({
    home: dir({
      pip: dir({
        'notes.txt': file(NOTE),
        snacks: dir({ 'fish.txt': file('three small fish') }),
        ...extra,
      }),
    }),
  })

/** Task 4: a new website on the web server. */
const WEB = 'web-01'
const webServer = (): DirNode =>
  dir({
    home: dir({
      pip: dir({
        'todo.txt': file('Set up the new shop. Its pictures go in shop/assets/img.'),
      }),
    }),
  })

/** The final challenge: a new project on the build server. */
const BUILD = 'build-01'
const buildServer = (): DirNode =>
  dir({
    home: dir({
      pip: dir({
        backups: dir({ 'mon.tar': file('monday'), 'tue.tar': file('tuesday'), 'wed.tar': file('wednesday') }),
        'readme.txt': file(
          'New project: blog. It needs the folders blog/posts and blog/images, an empty file blog/posts/first.txt, and one folder called "old drafts". The folder backups is already here.',
        ),
      }),
    }),
  })

const at = (path: string) => `${HOME}/${path}`
const hasDir = (path: string) => (shell: ShellState) => isDir(getNode(shell.fs, at(path)))
const hasFile = (path: string) => (shell: ShellState) => isFile(getNode(shell.fs, at(path)))
const alone = (name: string) => (_shell: ShellState, last: CommandResult) => ran(last, name) && wordsOf(last).length === 1
const on = (name: 'ls' | 'cat', path: string) => (shell: ShellState, last: CommandResult) => ran(last, name) && namedPath(last, shell, at(path))
/** This command failed, and its error ends with these words. */
const refused = (name: string, words: string) => (_shell: ShellState, last: CommandResult) =>
  wordsOf(last)[0] === name && last.code !== 0 && last.stderr.includes(words)

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(seedFs: DirNode, objectives: Objective[], host?: string): ChallengeTest {
  return { kind: 'challenge', seedFs, startDir: HOME, commands: COMMANDS, teaches: [], ...(host ? { host } : {}), objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'Make a folder with mkdir',
    pages: [
      'So far you have looked at what is there. Now you will make things.\n\nOn Linux a folder is called a **directory**. The command that makes one is `mkdir`, short for "make directory". You give it the name of the new directory: `mkdir treasure`.',
      'The new directory appears in the folder you are in, and it starts out empty.\n\nWhen `mkdir` works, it prints nothing at all. Linux commands are quiet when things go well. No news is good news.\n\nSo how do you know it worked? Look. `ls` shows the new name.\n\nGive `mkdir` several names and it makes them all: `mkdir ropes lamps`.',
      'You will use `mkdir` whenever work needs a place of its own: a folder for a new project, for today\'s backup, for the logs you are about to collect.\n\nThis task is in your home folder in the caves.',
    ],
    practice: practice(caves(), [
      {
        id: 't1-look',
        label: 'First see what is here: ls',
        hint: 'Type ls and press Enter.',
        answer: 'ls',
        why: 'ls lists the folder you are in, so you know what is there before you add to it.',
        check: alone('ls'),
      },
      {
        id: 't1-mkdir',
        label: 'Make a directory called treasure: mkdir treasure',
        hint: 'Type mkdir, a space, then treasure.',
        answer: 'mkdir treasure',
        why: 'mkdir makes a new, empty directory with the name you give it, in the folder you are in.',
        check: hasDir('treasure'),
      },
      {
        id: 't1-see',
        label: 'mkdir printed nothing. Check that it worked: ls',
        hint: 'Type ls again and look for the new name.',
        answer: 'ls',
        why: 'mkdir is silent when it works, so ls is how you see the new directory.',
        check: (shell, last) => alone('ls')(shell, last) && hasDir('treasure')(shell),
      },
      asks('t1-empty', 'Answer: what is inside the new directory?', 'List it: ls, a space, then treasure.', 'ls treasure', {
        question: 'What is inside treasure right now?',
        options: ['Nothing, it is empty', 'A copy of notes.txt', 'A file called fish.txt', 'Another directory called treasure'],
        correct: 0,
        nudge: 'List the new directory by name, and count the names ls prints.',
        right: 'ls treasure printed no names, and no error either. A new directory starts out empty.',
      }),
      {
        id: 't1-two',
        label: 'Now make two directories with one line: mkdir ropes lamps',
        hint: 'Type mkdir, a space, ropes, a space, then lamps.',
        answer: 'mkdir ropes lamps',
        why: 'mkdir makes a directory for each name you give it.',
        check: (shell) => hasDir('ropes')(shell) && hasDir('lamps')(shell),
      },
    ]),
  },
  {
    title: 'Make an empty file with touch',
    pages: [
      'A directory holds files. The quickest way to make a file is `touch`, with the name of the new file: `touch map.txt`.\n\nThe file it makes is empty: zero bytes, nothing inside. It is a place for content that will come later.',
      'Like every command that takes a name, `touch` also takes a path. `touch treasure/map.txt` makes the file inside treasure, and you stay where you are.',
      'What if the file is already there? Then `touch` leaves what is inside alone. It only sets the file\'s time to now, as if you had touched it. That is where the name comes from.\n\nSo `touch` is safe to run on a file you care about.\n\nAt work you will meet empty files that mean something just by being there, like a file that says "a backup is running".',
    ],
    practice: practice(caves({ treasure: dir({}) }), [
      {
        id: 't2-touch',
        label: 'Make an empty file inside treasure, from here: touch treasure/map.txt',
        hint: 'Type touch, a space, then treasure/map.txt.',
        answer: 'touch treasure/map.txt',
        why: 'touch makes an empty file when no file with that name exists, and the path puts it inside treasure.',
        check: hasFile('treasure/map.txt'),
      },
      {
        id: 't2-cat',
        label: 'Print the new file: cat treasure/map.txt',
        hint: 'Type cat, a space, then treasure/map.txt.',
        answer: 'cat treasure/map.txt',
        why: 'cat prints what is inside a file, and for an empty file that is nothing.',
        check: on('cat', 'treasure/map.txt'),
      },
      asks('t2-empty', 'Answer: what did cat print?', 'Look at what came between your command and the next prompt.', 'cat treasure/map.txt', {
        question: 'What did cat print for the new file?',
        options: ['The word map', 'Nothing: the file is empty', 'An error: No such file or directory', 'The text of notes.txt'],
        correct: 1,
        nudge: 'Look at what is between the cat line and the prompt under it.',
        right: 'cat printed nothing and gave no error. The file is there, and it is empty.',
      }),
      {
        id: 't2-again',
        label: 'Now touch a file that already has something in it: touch notes.txt',
        hint: 'Type touch, a space, then notes.txt.',
        answer: 'touch notes.txt',
        why: 'On a file that exists, touch only sets its time to now and leaves what is inside alone.',
        check: (_shell, last) => ran(last, 'touch') && last.input.includes('notes.txt'),
      },
      asks('t2-safe', 'Answer: did touch change the note?', 'Print the file: cat, a space, then notes.txt.', 'cat notes.txt', {
        question: 'What is in notes.txt after touch?',
        options: ['Nothing, touch emptied it', 'The note, exactly as it was', 'The note, twice', 'The word touched'],
        correct: 1,
        nudge: 'Print the file and read what is in it now.',
        right: `cat printed "${NOTE}" The note is still there: touch did not change a word of it.`,
      }),
    ]),
  },
  {
    title: 'File exists, and No such file or directory',
    pages: [
      'Two errors come up again and again when you make things. Both are easy to read once you have seen them.\n\nThe first: the name is taken. A directory cannot have two things with the same name, so `mkdir` refuses and says "File exists".',
      '"File exists" is said about any name that is taken, a file or a directory. Nothing was changed, and what was there is unharmed.\n\nRead it as a question: did I mean the one that is already there, or do I need another name?',
      'The second: "No such file or directory". You asked for something inside a directory that is not there.\n\n`touch camp/list.txt` can only work when camp exists. `touch` makes files. It does not make the directories on the way.\n\nThe fix is to make the directory first, then the file.',
    ],
    practice: practice(caves({ treasure: dir({ 'map.txt': file('') }) }), [
      {
        id: 't3-exists',
        label: 'Make the first error on purpose. snacks is already here: mkdir snacks',
        hint: 'Type mkdir, a space, then snacks. Then read the error.',
        answer: 'mkdir snacks',
        why: 'The name snacks is taken, so mkdir refuses and changes nothing.',
        mistake: true,
        check: refused('mkdir', 'File exists'),
      },
      {
        id: 't3-nowhere',
        label: 'Now the second one. There is no directory camp yet: touch camp/list.txt',
        hint: 'Type touch, a space, then camp/list.txt. Then read the error.',
        answer: 'touch camp/list.txt',
        why: 'touch does not make the directory camp, and a file cannot be made inside a directory that is not there.',
        mistake: true,
        check: refused('touch', 'No such file or directory'),
      },
      {
        id: 't3-camp',
        label: 'Fix it in two steps. First the directory: mkdir camp',
        hint: 'Type mkdir, a space, then camp.',
        answer: 'mkdir camp',
        why: 'The directory has to exist before anything can be made inside it.',
        check: hasDir('camp'),
      },
      {
        id: 't3-list',
        label: 'Then the file, with the line that failed before: touch camp/list.txt',
        hint: 'The same touch line as before. This time camp is there.',
        answer: 'touch camp/list.txt',
        why: 'Now that camp exists, touch can make the file inside it.',
        check: hasFile('camp/list.txt'),
      },
      asks('t3-check', 'Answer: is the file there now?', 'List camp: ls, a space, then camp.', 'ls camp', {
        question: 'What does camp hold now?',
        options: ['Nothing', 'list.txt', 'camp', 'snacks'],
        correct: 1,
        nudge: 'List the directory camp and read the name ls prints.',
        right: 'ls camp printed list.txt. The same touch line failed, then worked: the only change was that camp was there.',
      }),
    ]),
  },
  {
    title: 'A whole path at once: mkdir -p',
    pages: [
      '`mkdir` makes one directory: the last name of the path you give it. Everything before that must already be there.\n\nSo on a fresh machine `mkdir shop/assets/img` fails with "No such file or directory". There is no shop yet, and no assets.',
      'You could make them one at a time. Or add the option `-p`, for "parents": `mkdir -p shop/assets/img` makes every missing directory on the way, then the last one.',
      '`-p` changes one more thing: it does not mind when the directory is already there. No "File exists", no error.\n\nThat is why setup scripts use `mkdir -p`: it makes the directory if it is missing and does nothing if it is not.\n\nOne caution: with `-p`, a typing mistake in the path makes a directory with the wrong name, quietly.\n\nThis task is on the web server, web-01.',
    ],
    practice: practice(
      webServer(),
      [
        {
          id: 't4-fail',
          label: 'Try it without the option first, on purpose: mkdir shop/assets/img',
          hint: 'Type mkdir, a space, then shop/assets/img. Then read the error.',
          answer: 'mkdir shop/assets/img',
          why: 'Plain mkdir only makes the last directory, and shop and assets are not there yet.',
          mistake: true,
          check: refused('mkdir', 'No such file or directory'),
        },
        {
          id: 't4-parents',
          label: 'Now with the option, to make all three: mkdir -p shop/assets/img',
          hint: 'Type mkdir, a space, -p, a space, then the same path.',
          answer: 'mkdir -p shop/assets/img',
          why: 'With -p, mkdir makes every missing directory on the way to the last one.',
          check: hasDir('shop/assets/img'),
        },
        asks('t4-check', 'Answer: what is inside shop/assets?', 'List it: ls, a space, then shop/assets.', 'ls shop/assets', {
          question: 'What did mkdir -p make inside shop/assets?',
          options: ['Nothing', 'shop', 'img', 'assets'],
          correct: 2,
          nudge: 'List shop/assets and read the name ls prints.',
          right: 'ls shop/assets printed img. One command made shop, then assets inside it, then img inside that.',
        }),
        {
          id: 't4-twice',
          label: 'Run the very same line a second time: mkdir -p shop/assets/img',
          predict: {
            prompt: 'All three directories are there now. What will the same line do the second time?',
            options: ['Refuse, and say File exists', 'Make a second img inside the first', 'Nothing, and no error'],
            correct: 2,
            proof: (shell) => promptLine(shell),
            explain: 'With -p, a directory that is already there is not an error. Nothing is printed and nothing changes, so the line is safe to run again.',
          },
          hint: 'Type the line again, or press the up arrow to bring it back.',
          answer: 'mkdir -p shop/assets/img',
          why: 'With -p, mkdir does not complain when the directory is already there.',
          check: (shell, last) =>
            ran(last, 'mkdir') && last.code === 0 && /(^|\s)-\w*p/.test(last.input) && hasDir('shop/assets/img')(shell),
        },
        {
          id: 't4-file',
          label: 'The path is there, so a file can go at the bottom of it: touch shop/assets/img/logo.txt',
          hint: 'Type touch, a space, then shop/assets/img/logo.txt.',
          answer: 'touch shop/assets/img/logo.txt',
          why: 'Every directory on the way exists now, so touch can make the file inside the last one.',
          check: hasFile('shop/assets/img/logo.txt'),
        },
      ],
      WEB,
    ),
  },
  {
    title: 'Names, and names with spaces',
    pages: [
      'A name can hold almost any character. The one you cannot use is the slash, because it separates the names in a path.\n\nCapital letters count: notes.txt and Notes.txt are two different files. A name that starts with a dot is hidden.',
      'The character that causes trouble is the space. The shell splits a line into words at each space, so `mkdir trip plan` does not make one directory. It makes two: trip and plan.\n\nTo keep a space inside one name, put the name in quotes: `mkdir "trip plan"`.',
      'When `ls` prints to a terminal, it shows such a name in quotes too. That tells you this is one name, not two.\n\nYou will need the quotes every time you type that name, in every command. So most people at work avoid spaces and write trip-plan or trip_plan, in small letters. Do the same, and paths stay easy to type.',
    ],
    practice: practice(caves(), [
      {
        id: 't5-two',
        label: 'See the trap first. Type it without quotes: mkdir trip plan',
        hint: 'Type mkdir, a space, trip, a space, then plan.',
        answer: 'mkdir trip plan',
        why: 'The shell splits the line at the space, so mkdir is given two names and makes two directories.',
        check: (shell) => hasDir('trip')(shell) && hasDir('plan')(shell),
      },
      asks('t5-count', 'Answer: what did that line make?', 'Type ls and read the names.', 'ls', {
        question: 'What did mkdir trip plan make?',
        options: ['One directory called trip plan', 'Two directories: plan and trip', 'One directory called trip', 'Nothing: it printed an error'],
        correct: 1,
        nudge: 'List the folder and look for the new names. Are they one name or two?',
        right: 'ls printed plan and trip as two names. mkdir was given two words, so it made two directories, and said nothing.',
      }),
      {
        id: 't5-quoted',
        label: 'Now make one directory with a space in its name: mkdir "trip plan"',
        hint: 'Type mkdir, a space, then trip plan inside double quotes.',
        answer: 'mkdir "trip plan"',
        why: 'Inside quotes the space is part of the name, so mkdir is given one name.',
        check: hasDir('trip plan'),
      },
      {
        id: 't5-ls',
        label: 'See how ls shows it: ls',
        hint: 'Type ls and press Enter.',
        answer: 'ls',
        why: 'On a terminal, ls prints a name with a space in quotes, so one name cannot be mistaken for two.',
        check: (shell, last) => alone('ls')(shell, last) && hasDir('trip plan')(shell),
      },
      asks('t5-shown', 'Answer: how does ls show the new name?', 'Read the last name on the line ls printed.', 'ls', {
        question: 'How did ls print the directory with the space?',
        options: ["'trip plan', in quotes", 'trip plan, like the other names', 'trip_plan, with an underscore', 'It left the name out'],
        correct: 0,
        nudge: 'Look at the end of the line. Something is around that name.',
        right: "ls printed 'trip plan' in quotes, next to plan and trip. The quotes are not part of the name: they show where it starts and ends.",
      }),
      {
        id: 't5-cd',
        label: 'Every command needs the quotes for this name. Walk into it: cd "trip plan"',
        hint: 'Type cd, a space, then trip plan inside double quotes.',
        answer: 'cd "trip plan"',
        why: 'Without the quotes cd would be given two words, and inside them the space is part of the one name.',
        check: (shell) => shell.cwd === at('trip plan'),
      },
    ]),
  },
]

export const digAFolder: Level = {
  id: 'w2-l4-dig-a-folder',
  world: 2,
  level: 4,
  title: 'Dig a Folder',
  blurb: 'Make directories and empty files, and read the two errors you will meet.',
  xp: 50,
  lastChecked: '2026-12-12',
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    '`mkdir NAME` makes a **directory** and `touch NAME` makes an empty file. Both print nothing when they work.',
    '"File exists" means the name is taken. "No such file or directory" means a directory on the way is missing.',
    '`mkdir -p` makes every missing directory of a path, and does not mind if they are already there.',
    'A space splits a name in two: quote it, as in `mkdir "trip plan"`, or better, use a hyphen.',
  ],
  sources: [
    { title: 'mkdir(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/mkdir.1.html' },
    { title: 'touch(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/touch.1.html' },
    { title: 'Quoting, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Quoting.html' },
    { title: 'Formatting the file names, GNU Coreutils manual, gnu.org', url: 'https://www.gnu.org/software/coreutils/manual/html_node/Formatting-the-file-names.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: buildServer(),
    startDir: HOME,
    host: BUILD,
    commands: COMMANDS,
    teaches: ['mkdir', 'touch'],
    noHints: true,
    objectives: [
      {
        id: 'final-readme',
        label: 'You are on the build server, build-01. A note says what to set up. Print the file readme.txt',
        hint: '',
        answer: 'cat readme.txt',
        why: 'cat prints the note, which names everything the project needs.',
        check: on('cat', 'readme.txt'),
      },
      asks('final-file', 'Answer: which file does the note ask for?', '', 'cat readme.txt', {
        question: 'Which empty file does the project need?',
        options: ['blog/first.txt', 'blog/posts/first.txt', 'blog/images/first.txt', 'backups/first.txt'],
        correct: 1,
        nudge: '',
        right: 'The note asks for an empty file blog/posts/first.txt.',
      }),
      {
        id: 'final-dirs',
        label: 'Make the two folders the note asks for inside blog',
        hint: '',
        answer: 'mkdir -p blog/posts blog/images',
        why: 'With -p, mkdir makes blog on the way, and it takes both paths in one line.',
        check: (shell) => hasDir('blog/posts')(shell) && hasDir('blog/images')(shell),
      },
      {
        id: 'final-touch',
        label: 'Make the empty file the note asks for',
        hint: '',
        answer: 'touch blog/posts/first.txt',
        why: 'touch makes an empty file, and the path puts it inside blog/posts.',
        check: hasFile('blog/posts/first.txt'),
      },
      {
        id: 'final-space',
        label: 'Make the folder with the space in its name, as one folder',
        hint: '',
        answer: 'mkdir "old drafts"',
        why: 'The quotes keep the space inside one name.',
        check: hasDir('old drafts'),
      },
      asks('final-backups', 'Answer: what is already in backups?', '', 'ls backups', {
        question: 'How many files are in the folder backups?',
        options: ['None', 'Two', 'Three', 'Four'],
        correct: 2,
        nudge: '',
        right: 'ls backups printed mon.tar, tue.tar and wed.tar: three files.',
      }),
      {
        id: 'final-look',
        label: 'Finish by listing your home folder, to see everything you made',
        hint: '',
        answer: 'ls',
        why: 'ls shows the new names next to the ones that were there.',
        check: (shell, last) => alone('ls')(shell, last) && hasDir('old drafts')(shell) && hasDir('blog')(shell),
      },
    ],
  },
}
