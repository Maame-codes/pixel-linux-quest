import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file, type DirNode } from '../../shell'
import { namedPath, operandsOf, promptLine, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// Finding Your Way, built to the Lesson standard (CLAUDE.md): five tasks and
// a final challenge with no hints. No comic has been supplied for this level,
// so it has no knowledge break.
//
// Moving Around taught relative paths: names, two dots, several steps. This
// level adds the other two places a path can start, the root (/) and the home
// folder (~), and one rule to tell them apart: look at the first character.
// It teaches no new command.
//
// The folders the learner lists are ones the level makes itself (under /srv,
// /etc/shop, /var/log/shop and the home folder). The top of a real system
// holds many more folders than a seed does, so `ls /` is never asked for:
// the checking job could not compare it. For the same reason every listed
// name is in small letters and no listing has a column that ends on a tab
// stop (see First Commands).

const HOME = '/home/pip'
const COMMANDS = ['cat', 'cd', 'echo', 'ls', 'pwd']

const ISLAND = '/srv/island'
const HARBOUR = `${ISLAND}/harbour`
const LIGHTHOUSE = `${ISLAND}/lighthouse`

/** Tasks 1 to 4: the island's own corner of the system, far from the home folder. */
const island = (): DirNode =>
  dir({
    etc: dir({}),
    home: dir({
      pip: dir({
        'notes.txt': file('The key in the lighthouse opens the vault.'),
        cave: dir({
          'crystal.txt': file('a glowing crystal'),
          pool: dir({ 'fish.txt': file('a pale cave fish') }),
        }),
      }),
    }),
    srv: dir({
      island: dir({
        'map.txt': file('Harbour to the south, lighthouse to the north.'),
        harbour: dir({ 'boats.txt': file('three fishing boats'), 'nets.txt': file('nets, drying in the sun') }),
        lighthouse: dir({ 'key.txt': file('a heavy iron key'), 'lamp.txt': file('the great lamp') }),
      }),
    }),
    var: dir({ log: dir({}) }),
  })

/** Task 5: the web shop's server, with a ticket that names two absolute paths. */
const WEB = 'web-01'
const SHOP_CONF = '/etc/shop/shop.conf'
const SHOP_LOG = '/var/log/shop/shop.log'
const webServer = (): DirNode =>
  dir({
    etc: dir({ shop: dir({ 'shop.conf': file('hours=9-17\nport=8080') }) }),
    home: dir({
      pip: dir({
        'ticket.txt': file(`The shop shows no opening hours since this morning. Settings: ${SHOP_CONF}. Log: ${SHOP_LOG}.`),
      }),
    }),
    var: dir({ log: dir({ shop: dir({ 'shop.log': file('ERROR shop.conf, line 1: hours must be written like 09:00-17:00') }) }) }),
  })

/** The final challenge: an application server. The learner starts deep under /srv. */
const APP = 'app-02'
const CURRENT = '/srv/app/current'
const RELEASES = '/srv/app/releases'
const APP_CONF = '/etc/app/app.conf'
const appServer = (): DirNode =>
  dir({
    etc: dir({ app: dir({ 'app.conf': file('port=9000\nworkers=4') }) }),
    home: dir({
      pip: dir({
        'handover.txt': file(`Settings: ${APP_CONF}. Older releases are in the folder releases, next to current.`),
      }),
    }),
    srv: dir({
      app: dir({
        current: dir({ 'app.txt': file('release v12') }),
        releases: dir({ v10: dir({}), v11: dir({}), v12: dir({}) }),
      }),
    }),
  })

/** How the path a command was given starts: '/', '~' or 'here'. */
function startOf(last: CommandResult): '/' | '~' | 'here' | 'none' {
  // The words as typed, before the shell swapped ~ for the home folder.
  const typed = last.input.trim().split(/\s+/).slice(1).filter((w) => !w.startsWith('-'))
  if (typed.length === 0) return 'none'
  if (typed[0].startsWith('/')) return '/'
  if (typed[0].startsWith('~')) return '~'
  return 'here'
}

const at = (path: string) => (shell: ShellState) => shell.cwd === path
const alone = (name: string) => (_shell: ShellState, last: CommandResult) => ran(last, name) && wordsOf(last).length === 1
/** This command, on this place, with a path that starts the given way. */
const on =
  (name: 'ls' | 'cat', path: string, start?: '/' | '~' | 'here') =>
  (shell: ShellState, last: CommandResult): boolean =>
    ran(last, name) && namedPath(last, shell, path) && (start === undefined || startOf(last) === start)
/** cd that failed on this path as typed. */
const cdFails = (typed: string) => (_shell: ShellState, last: CommandResult) =>
  wordsOf(last)[0] === 'cd' && last.code !== 0 && last.stderr.includes(`cd: ${typed}: No such file or directory`)
/** This command failed with "No such file or directory" on this path as typed. */
const fails = (name: string, typed: string) => (_shell: ShellState, last: CommandResult) =>
  wordsOf(last)[0] === name && last.code !== 0 && last.stderr.includes(typed) && last.stderr.includes('No such file or directory')

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(seedFs: DirNode, startDir: string, objectives: Objective[], host?: string): ChallengeTest {
  return { kind: 'challenge', seedFs, startDir, commands: COMMANDS, teaches: [], ...(host ? { host } : {}), objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'The root: one top for everything',
    pages: [
      'In Moving Around every path started from where you stood: a name, or two dots. Those are **relative paths**. They are short, and they only work from the right place.\n\nThere is a second kind, which works from anywhere.',
      'All the folders of a Linux system hang from one top folder: the **root**. Its name is a single slash, `/`.\n\nAn **absolute path** starts at the root and names every folder on the way down, with a slash between them. `/srv/island` means: start at the root, go into srv, then into island.',
      'You have met absolute paths already: `pwd` always answers with one.\n\nThey are not only for `cd`. Any command that takes a file or a folder takes an absolute path too. So you can list a folder on the far side of the system without going there.',
    ],
    practice: practice(island(), HOME, [
      {
        id: 't1-root',
        label: 'Go to the root, the top of everything: cd /',
        predict: {
          prompt: 'You are in your home folder, which the prompt shows as ~. What will the prompt show once you are at the root?',
          options: ['~/', '/root', '/'],
          correct: 2,
          proof: (shell) => promptLine(shell),
          explain: 'The root has the shortest name there is: one slash. It is not inside your home, so the prompt cannot write it with ~.',
        },
        hint: 'Type cd, a space, then one slash.',
        answer: 'cd /',
        why: 'A single slash is the name of the root, the folder every other folder hangs from.',
        check: at('/'),
      },
      {
        id: 't1-pwd',
        label: 'Check where you are: pwd',
        hint: 'Type pwd and press Enter.',
        answer: 'pwd',
        why: 'pwd prints your place as an absolute path, and at the root that path is one slash.',
        check: alone('pwd'),
      },
      {
        id: 't1-far',
        label: 'From up here, list a folder two steps down, with its absolute path: ls /srv/island',
        hint: 'Type ls, a space, then /srv/island. Start the path with a slash.',
        answer: `ls ${ISLAND}`,
        why: 'An absolute path names the whole way from the root, so ls finds the folder from wherever you are.',
        check: on('ls', ISLAND, '/'),
      },
      asks('t1-what', 'Answer: what is in /srv/island?', 'Read the line under your ls.', `ls ${ISLAND}`, {
        question: 'Which file is in /srv/island, next to the two folders?',
        options: ['boats.txt', 'map.txt', 'notes.txt', 'key.txt'],
        correct: 1,
        nudge: 'ls printed three names. Two are folders. The third ends in .txt.',
        right: 'ls printed harbour, lighthouse and map.txt. You read a folder two steps away and never left the root.',
      }),
    ]),
  },
  {
    title: 'Read the first character',
    pages: [
      'How do you tell where a path starts? Look at its first character.\n\n- A slash: the path starts at the root. It is absolute.\n- Anything else, a name or two dots: it starts in the folder you are in. It is relative.\n\nThat one character changes everything.',
      'The classic slip is to drop the first slash. From your home folder, `cd srv/island` does not mean `/srv/island`. It means "a folder called srv, here, in my home". There is none, so bash says "No such file or directory".\n\nThe path was fine. It started in the wrong place.',
      'The opposite slip is a slash too many. Inside `/srv/island` the folder harbour is right in front of you, so `ls harbour` works.\n\nBut `ls /harbour` looks for harbour at the very top of the system, and it is not there.\n\nWhen a path fails, check its first character before anything else.',
    ],
    practice: practice(island(), HOME, [
      {
        id: 't2-slip',
        label: 'Make the classic slip on purpose. Leave out the first slash: cd srv/island',
        hint: 'Type cd, a space, then srv/island with no slash in front. Then read the error.',
        answer: 'cd srv/island',
        why: 'Without the slash the path starts in your home folder, and there is no srv in there.',
        mistake: true,
        check: cdFails('srv/island'),
      },
      {
        id: 't2-abs',
        label: 'Now with the slash, so the path starts at the root: cd /srv/island',
        hint: 'The same line with a slash before srv.',
        answer: `cd ${ISLAND}`,
        why: 'The slash in front makes the path absolute: it starts at the root, where srv really is.',
        check: at(ISLAND),
      },
      {
        id: 't2-extra',
        label: 'Now the opposite slip. Put a slash where none belongs: ls /harbour',
        hint: 'Type ls, a space, then /harbour with a slash in front. Then read the error.',
        answer: 'ls /harbour',
        why: 'With a slash in front, ls looks for harbour at the top of the system, where there is none.',
        mistake: true,
        check: fails('ls', '/harbour'),
      },
      {
        id: 't2-rel',
        label: 'The harbour is right here. List it with a relative path: ls harbour',
        hint: 'The same line without the slash.',
        answer: 'ls harbour',
        why: 'A path with no slash in front starts in the folder you are in, and harbour is in this one.',
        check: on('ls', HARBOUR, 'here'),
      },
      asks('t2-what', 'Answer: what is in the harbour?', 'Read the line under ls harbour.', 'ls harbour', {
        question: 'Which two files are in the harbour?',
        options: ['boats.txt and nets.txt', 'key.txt and lamp.txt', 'boats.txt and map.txt', 'nets.txt and fish.txt'],
        correct: 0,
        nudge: 'Look at the last line that is not red.',
        right: 'ls harbour printed boats.txt and nets.txt. The same word failed with a slash in front and worked without it.',
      }),
    ]),
  },
  {
    title: 'Home, and the ~ shortcut',
    pages: [
      'One absolute path is special: your **home** folder. Your own files live there, and every new terminal starts there.\n\nBecause you go there so often, the shell has a short name for it: `~`, the tilde. Before a command runs, the shell swaps `~` for the full path of your home.',
      'So a path can start in a third place. `~/cave` means: the folder cave, in my home. Like an absolute path, it works from anywhere.\n\nThe first-character rule now has three lines. A slash starts at the root. A tilde starts at your home. Anything else starts in the folder you are in.',
      'Going home is the most common trip of all, so it has the shortest command: `cd` with nothing after it.\n\nThe prompt uses the tilde too. Inside your home it shows the tilde in place of the long path. Outside your home it shows the path in full, because there is nothing to shorten.\n\nThis task starts in the lighthouse.',
    ],
    practice: practice(island(), LIGHTHOUSE, [
      {
        id: 't3-echo',
        label: 'See what the shell swaps the tilde for: echo ~',
        hint: 'Type echo, a space, then the tilde sign.',
        answer: 'echo ~',
        why: 'The shell replaces ~ with the path of your home before echo runs, so echo prints that path.',
        check: (_shell, last) => last.code === 0 && last.input.trim() === 'echo ~',
      },
      asks('t3-home', 'Answer: which path does ~ stand for?', 'It is the line echo printed.', 'echo ~', {
        question: 'Which path did the shell put in place of ~?',
        options: ['/', '/home', '/home/pip', '/srv/island/lighthouse'],
        correct: 2,
        nudge: 'Read the whole line under your echo.',
        right: 'echo printed /home/pip. echo never saw the tilde: the shell had already swapped it for the path of your home.',
      }),
      {
        id: 't3-far',
        label: 'List the cave in your home from here, without moving: ls ~/cave',
        hint: 'Type ls, a space, the tilde, a slash, then cave.',
        answer: 'ls ~/cave',
        why: 'A path that starts with ~ starts at your home, so it reaches the cave from anywhere.',
        check: on('ls', `${HOME}/cave`, '~'),
      },
      asks('t3-cave', 'Answer: what is in your cave?', 'Read the line under ls ~/cave.', 'ls ~/cave', {
        question: 'What did ls find in the cave in your home?',
        options: ['key.txt and lamp.txt', 'crystal.txt and pool', 'boats.txt and nets.txt', 'notes.txt and cave'],
        correct: 1,
        nudge: 'Two names: one ends in .txt, the other is a folder.',
        right: 'ls ~/cave printed crystal.txt and pool. You are still in the lighthouse: the prompt has not changed.',
      }),
      {
        id: 't3-go',
        label: 'Now go there, two steps into your home in one path: cd ~/cave/pool',
        hint: 'Type cd, a space, then ~/cave/pool.',
        answer: 'cd ~/cave/pool',
        why: 'The tilde stands for your home, and the rest of the path goes down from there.',
        check: at(`${HOME}/cave/pool`),
      },
      {
        id: 't3-cd',
        label: 'Go home with the shortest command there is: cd',
        hint: 'Type cd and press Enter, with nothing after it.',
        answer: 'cd',
        why: 'cd with nothing after it takes you to your home folder, from anywhere.',
        check: (shell, last) => shell.cwd === HOME && last.input.trim() === 'cd',
      },
    ]),
  },
  {
    title: 'Many paths, one place',
    pages: [
      'A folder has one absolute path, but many paths lead to it. From the harbour, the lighthouse next door is `../lighthouse`. From anywhere at all, it is `/srv/island/lighthouse`.\n\nBoth are right. Which one you type is a choice.',
      'Use a relative path when the place is near. It is shorter, and you can see what you mean.\n\nUse a path that starts with a slash or with `~` when the place is far away, and whenever you write a path down. A note that says "look in ../lighthouse" only helps a reader who stands where you stood.',
      'One more name: a single dot, `.`, is the folder you are in. `ls .` lists here, the same as plain `ls`.\n\nYou will not type it often today. It is why a relative path "starts here", and you will need it when you copy files to "here".\n\nThis task starts in the harbour.',
    ],
    practice: practice(island(), HARBOUR, [
      {
        id: 't4-rel',
        label: 'List the lighthouse next door with a relative path: ls ../lighthouse',
        hint: 'Type ls, a space, two dots, a slash, then lighthouse.',
        answer: 'ls ../lighthouse',
        why: 'Two dots go up to /srv/island, and lighthouse is inside it.',
        check: on('ls', LIGHTHOUSE, 'here'),
      },
      {
        id: 't4-abs',
        label: 'Now list the same folder with its absolute path: ls /srv/island/lighthouse',
        hint: 'Type ls, a space, then /srv/island/lighthouse.',
        answer: `ls ${LIGHTHOUSE}`,
        why: 'The absolute path names the whole way from the root, so it means the lighthouse from anywhere.',
        check: on('ls', LIGHTHOUSE, '/'),
      },
      asks('t4-same', 'Answer: did both paths lead to the same place?', 'Compare the two lines ls printed.', `ls ${LIGHTHOUSE}`, {
        question: 'What did the two commands print?',
        options: [
          'The same two names: key.txt and lamp.txt',
          'Different names: the first printed boats.txt and nets.txt',
          'The second one printed an error',
        ],
        correct: 0,
        nudge: 'Read the line under each of your two commands.',
        right: 'Both printed key.txt and lamp.txt. Two different paths, one folder. The short one only works from the harbour.',
      }),
      {
        id: 't4-note',
        label: 'Your notes are in your home folder. Print them from here: cat ~/notes.txt',
        hint: 'Type cat, a space, the tilde, a slash, then notes.txt.',
        answer: 'cat ~/notes.txt',
        why: 'A path that starts with ~ reaches a file in your home from any folder.',
        check: on('cat', `${HOME}/notes.txt`, '~'),
      },
      asks('t4-key', 'Answer: what does the note say?', 'Read the sentence cat printed.', 'cat ~/notes.txt', {
        question: 'According to your note, what opens the vault?',
        options: ['The lamp in the lighthouse', 'The key in the lighthouse', 'A boat in the harbour', 'The map of the island'],
        correct: 1,
        nudge: 'The note is one sentence. It names a thing and a place.',
        right: 'The note says: The key in the lighthouse opens the vault. You read a file in your home from the harbour.',
      }),
      {
        id: 't4-dot',
        label: 'Last one. List the folder you are in by its own name, the single dot: ls .',
        hint: 'Type ls, a space, then one dot.',
        answer: 'ls .',
        why: 'A single dot is the name of the folder you are in, so ls . lists here.',
        check: (shell, last) => ran(last, 'ls') && operandsOf(last).length === 1 && operandsOf(last)[0] === '.' && shell.cwd === HARBOUR,
      },
    ]),
  },
  {
    title: 'Paths in a ticket',
    pages: [
      'At work, paths reach you in writing: in a ticket, a chat message, a page of notes. They are almost always absolute, for the reason you just saw. The writer cannot know where you will be standing.',
      'Three places come up again and again on a server. Settings are kept under `/etc`. Logs are kept under `/var/log`. The files of a site or a service are often under `/srv`.\n\nYou do not have to walk there. Hand the full path to `cat` or `ls`, and stay where you are.',
      'And when the path from the ticket fails? Check its first character. When a path is copied by hand, the slash at the front is the first thing to get lost.\n\nThis task is on the web shop\'s server, web-01. A ticket is waiting in your home folder.',
    ],
    practice: practice(
      webServer(),
      HOME,
      [
        {
          id: 't5-ticket',
          label: 'Read the ticket: cat ticket.txt',
          hint: 'Type cat, a space, then ticket.txt.',
          answer: 'cat ticket.txt',
          why: 'The ticket is a file in the folder you are in, so its name alone is enough.',
          check: on('cat', `${HOME}/ticket.txt`),
        },
        {
          id: 't5-slip',
          label: 'Copy the first path by hand, and lose the slash on purpose: cat etc/shop/shop.conf',
          hint: 'Type cat, a space, then etc/shop/shop.conf with no slash in front. Then read the error.',
          answer: 'cat etc/shop/shop.conf',
          why: 'Without the first slash the path starts in your home folder, and there is no etc in there.',
          mistake: true,
          check: fails('cat', 'etc/shop/shop.conf'),
        },
        {
          id: 't5-conf',
          label: 'Now print the settings with the path as the ticket wrote it: cat /etc/shop/shop.conf',
          hint: 'The same line with a slash before etc.',
          answer: `cat ${SHOP_CONF}`,
          why: 'The path in the ticket is absolute, so it works from your home folder as it is.',
          check: on('cat', SHOP_CONF, '/'),
        },
        asks('t5-hours', 'Answer: how are the opening hours written?', 'Look at the line that starts with hours.', `cat ${SHOP_CONF}`, {
          question: 'What does the settings file say about the opening hours?',
          options: ['hours=09:00-17:00', 'hours=9-17', 'hours=closed', 'It has no line about hours'],
          correct: 1,
          nudge: 'The file has two lines. Read the first one exactly as it is printed.',
          right: 'The file says hours=9-17. Keep that in mind, and read what the log thinks of it.',
        }),
        {
          id: 't5-log',
          label: 'Print the log the ticket names: cat /var/log/shop/shop.log',
          hint: 'Type cat, a space, then /var/log/shop/shop.log.',
          answer: `cat ${SHOP_LOG}`,
          why: 'Logs are kept under /var/log, and the absolute path from the ticket leads straight to this one.',
          check: on('cat', SHOP_LOG, '/'),
        },
        asks('t5-cause', 'Answer: why are the opening hours missing?', 'The log line names the file, the line and the problem.', `cat ${SHOP_LOG}`, {
          question: 'Why does the shop show no opening hours?',
          options: [
            'The settings file is missing',
            'The hours are written in a form the shop does not accept',
            'The log file is full',
            'The shop runs on the wrong port',
          ],
          correct: 1,
          nudge: 'The log says how the hours must be written. Compare that with the line you read in the settings.',
          right: 'The log says hours must be written like 09:00-17:00, and the settings say 9-17. Two absolute paths from a ticket, and the cause is found.',
        }),
      ],
      WEB,
    ),
  },
]

export const findingYourWay: Level = {
  id: 'w2-l3-finding-your-way',
  world: 2,
  level: 3,
  title: 'Finding Your Way',
  blurb: 'Absolute paths, relative paths, and the ~ shortcut.',
  xp: 50,
  lastChecked: '2026-12-12',
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    'An **absolute path** starts at the root, `/`, and works from anywhere: `ls /srv/island`.',
    'The first character says where a path starts: a slash at the root, `~` at your home, anything else in the folder you are in.',
    '`cd` alone takes you home, and a path like `~/cave` reaches into your home from anywhere.',
    'When a path fails with "No such file or directory", look for a missing or an extra slash at the front.',
  ],
  sources: [
    { title: 'path_resolution(7) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man7/path_resolution.7.html' },
    { title: 'Tilde expansion, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Tilde-Expansion.html' },
    { title: 'pwd(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/pwd.1.html' },
    { title: 'hier(7) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man7/hier.7.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: appServer(),
    startDir: CURRENT,
    host: APP,
    commands: COMMANDS,
    teaches: [],
    noHints: true,
    objectives: [
      {
        id: 'final-where',
        label: 'You are on the server app-02, somewhere under /srv. Find out exactly where',
        hint: '',
        answer: 'pwd',
        why: 'pwd prints the absolute path of the folder you are in.',
        check: alone('pwd'),
      },
      {
        id: 'final-note',
        label: 'A handover note is in your home folder, in the file handover.txt. Print it without leaving this folder',
        hint: '',
        answer: 'cat ~/handover.txt',
        why: 'A path that starts with ~ reaches a file in your home from anywhere.',
        check: (shell, last) => on('cat', `${HOME}/handover.txt`)(shell, last) && shell.cwd === CURRENT,
      },
      asks('final-settings', 'Answer: where are the settings?', '', 'cat ~/handover.txt', {
        question: 'Which path does the note give for the settings?',
        options: ['/srv/app/app.conf', '/etc/app/app.conf', '~/app.conf', 'etc/app/app.conf'],
        correct: 1,
        nudge: '',
        right: 'The note says Settings: /etc/app/app.conf. It starts with a slash, so it is absolute and works from here.',
      }),
      {
        id: 'final-conf',
        label: 'Print the settings file',
        hint: '',
        answer: `cat ${APP_CONF}`,
        why: 'The absolute path from the note works from any folder.',
        check: on('cat', APP_CONF),
      },
      asks('final-port', 'Answer: which port?', '', `cat ${APP_CONF}`, {
        question: 'Which port does the application use?',
        options: ['4', '8080', '9000', '443'],
        correct: 2,
        nudge: '',
        right: 'The file says port=9000.',
      }),
      {
        id: 'final-releases',
        label: 'The note says the older releases are next to this folder. List them with a relative path',
        hint: '',
        answer: 'ls ../releases',
        why: 'Two dots go up to /srv/app, and releases is inside it.',
        check: on('ls', RELEASES, 'here'),
      },
      asks('final-newest', 'Answer: which release is the newest?', '', 'ls ../releases', {
        question: 'Which is the highest release in the list?',
        options: ['v10', 'v11', 'v12', 'v13'],
        correct: 2,
        nudge: '',
        right: 'ls printed v10, v11 and v12. The highest is v12.',
      }),
      {
        id: 'final-home',
        label: 'Go to your home folder with the shortest command there is',
        hint: '',
        answer: 'cd',
        why: 'cd with nothing after it goes to your home folder.',
        check: (shell, last) => shell.cwd === HOME && wordsOf(last)[0] === 'cd',
      },
      {
        id: 'final-jump',
        label: 'From home, go into the newest release with one absolute path',
        hint: '',
        answer: `cd ${RELEASES}/v12`,
        why: 'An absolute path names the whole way from the root, so one cd is enough from anywhere.',
        check: (shell, last) => shell.cwd === `${RELEASES}/v12` && startOf(last) === '/',
      },
    ],
  },
}
